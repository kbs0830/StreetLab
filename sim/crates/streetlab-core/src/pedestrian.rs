//! 行人：到達、號誌遵守、分段穿越、簡化 Social Force。

use serde::Serialize;

use crate::conflict::CONFLICT_HALF_M;
use crate::signal::{Phase, SignalState};
use crate::sim::Simulation;
use crate::social;

/// 成人與高齡步速（m/s）。1.2 是《2022 年臺灣公路容量手冊》19.2.1 的號誌化路口第 15 百分位速率，
/// 當成平均步速使用屬模型假設；0.8 用於高齡者也是模型假設（見 `docs/MODEL.md`）。
/// 號誌設計用的 1.0 m/s 是計算閃光時間的規定，不是行人實際走多快。
const ADULT_SPEED: f64 = 1.2;
const SENIOR_SPEED: f64 = 0.8;
/// 個人步速擾動比例。模型假設（未查證）。
const SPEED_JITTER: f64 = 0.1;
/// 闖紅燈者要求的時間餘裕（s）。模型假設（未查證）。
const GAP_MARGIN_S: f64 = 1.0;
/// 行人跨進車道前，對來車預看的時間（s）。模型假設（未查證）。
const PED_LOOKAHEAD_S: f64 = 1.0;
/// 路緣停等點離車道邊緣的距離。
const CURB_OFFSET_M: f64 = 0.5;

/// 出發側。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum PedestrianSide {
    /// y 較小的一側。
    Near,
    Far,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum PedState {
    /// 在路緣等待。
    AtCurb,
    Walking,
    /// 在庇護島等待下一段。
    AtRefuge,
}

#[derive(Debug, Clone)]
pub(crate) struct Pedestrian {
    pub id: u64,
    pub side: PedestrianSide,
    pub pos: [f64; 2],
    pub vel: [f64; 2],
    pub desired: f64,
    pub violator: bool,
    pub state: PedState,
    /// 目前（或下一段）要走第幾段，從 0 起。
    pub stage: usize,
    pub arrived_step: u64,
}

/// 對外唯讀的行人狀態。
#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PedView {
    pub id: u64,
    pub side: PedestrianSide,
    pub state: PedState,
    pub stage: usize,
    pub x: f64,
    pub y: f64,
    pub vx: f64,
    pub vy: f64,
}

impl Simulation {
    /// 某側行人第 `stage` 段的終點 y。
    fn stage_target(&self, side: PedestrianSide, stage: usize) -> f64 {
        let n = &self.net;
        let k = n.refuge_ys.len();
        match side {
            PedestrianSide::Near if stage < k => n.refuge_ys[stage],
            PedestrianSide::Near => n.road_end_y + CURB_OFFSET_M,
            PedestrianSide::Far if stage < k => n.refuge_ys[k - 1 - stage],
            PedestrianSide::Far => n.road_start_y - CURB_OFFSET_M,
        }
    }

    pub(crate) fn spawn_pedestrians(&mut self) {
        let t = self.time_s();
        let demand = self.scenario.demand.pedestrian;
        let half = self.net.crosswalk_width_m / 2.0 - social::RADIUS_M;
        for (i, side) in [PedestrianSide::Near, PedestrianSide::Far]
            .into_iter()
            .enumerate()
        {
            while self.ped_sources[i].due(t) {
                let rng = &mut self.ped_sources[i].stream;
                let x = (rng.uniform() * 2.0 - 1.0) * half;
                let base = if rng.uniform() < demand.senior_share {
                    SENIOR_SPEED
                } else {
                    ADULT_SPEED
                };
                let desired = base * (1.0 + SPEED_JITTER * (rng.uniform() * 2.0 - 1.0));
                let violator = rng.uniform() < demand.violation_share;
                let y = match side {
                    PedestrianSide::Near => self.net.road_start_y - CURB_OFFSET_M,
                    PedestrianSide::Far => self.net.road_end_y + CURB_OFFSET_M,
                };
                self.peds.push(Pedestrian {
                    id: self.next_id,
                    side,
                    pos: [x, y],
                    vel: [0.0, 0.0],
                    desired,
                    violator,
                    state: PedState::AtCurb,
                    stage: 0,
                    arrived_step: self.step,
                });
                self.next_id += 1;
                self.stats.pedestrians_spawned += 1;
            }
        }
    }

    /// 從目前位置走到本段終點，沿途車道在步行時間內是否都沒有車要到。
    fn gap_acceptable(&self, p: &Pedestrian) -> bool {
        let target = self.stage_target(p.side, p.stage);
        let (lo, hi) = (p.pos[1].min(target), p.pos[1].max(target));
        self.net.lanes.iter().enumerate().all(|(li, lane)| {
            if lane.y_center_m < lo || lane.y_center_m > hi {
                return true;
            }
            let leave = (lane.y_center_m - p.pos[1]).abs() + lane.width_m / 2.0;
            let need = leave / p.desired + GAP_MARGIN_S;
            self.vehicles
                .iter()
                .filter(|v| v.lane == li && !v.in_bay())
                .all(|v| {
                    if v.rear() >= lane.crosswalk_end_s {
                        return true;
                    }
                    let distance = lane.crosswalk_start_s - v.s;
                    if distance <= 0.0 {
                        return false;
                    }
                    // 靜止車的到達時間為無限大。
                    distance / v.v > need
                })
        })
    }

    fn may_start(&self, p: &Pedestrian, sig: SignalState) -> bool {
        if sig.phase == Phase::Walk {
            return true;
        }
        // 已在庇護島：清道時間夠走完下一段就繼續。
        if p.state == PedState::AtRefuge && sig.phase == Phase::PedClearance {
            let need = (self.stage_target(p.side, p.stage) - p.pos[1]).abs() / p.desired;
            if need <= sig.remaining as f64 * self.scenario.dt_s {
                return true;
            }
        }
        p.violator && self.gap_acceptable(p)
    }

    /// 下一步是否會走進車身占住、或 [`PED_LOOKAHEAD_S`] 秒內會到達的位置。
    fn blocked_by_vehicle(&self, pos: [f64; 2], next_y: f64) -> bool {
        let r = social::RADIUS_M;
        self.vehicles.iter().filter(|v| !v.in_bay()).any(|v| {
            let lane = &self.net.lanes[v.lane];
            let half = (v.params().width_m / 2.0).max(CONFLICT_HALF_M) + r;
            let inside = (pos[1] - lane.y_center_m).abs() <= half;
            let entering = (next_y - lane.y_center_m).abs() <= half;
            if inside || !entering {
                return false;
            }
            let (a, b) = (lane.x_of(v.s + v.v * PED_LOOKAHEAD_S), lane.x_of(v.rear()));
            pos[0] >= a.min(b) - r && pos[0] <= a.max(b) + r
        })
    }

    pub(crate) fn move_pedestrians(&mut self, sig: SignalState) {
        let dt = self.scenario.dt_s;
        let half = self.net.crosswalk_width_m / 2.0;
        // 起步判斷。
        let starting: Vec<usize> = (0..self.peds.len())
            .filter(|&i| {
                self.peds[i].state != PedState::Walking && self.may_start(&self.peds[i], sig)
            })
            .collect();
        for i in starting {
            self.peds[i].state = PedState::Walking;
            if sig.phase != Phase::Walk && sig.phase != Phase::PedClearance {
                self.stats.pedestrian_violations += 1;
            }
        }

        let walking: Vec<usize> = (0..self.peds.len())
            .filter(|&i| self.peds[i].state == PedState::Walking)
            .collect();
        let forces: Vec<[f64; 2]> = walking
            .iter()
            .map(|&i| {
                let p = &self.peds[i];
                let heading = (self.stage_target(p.side, p.stage) - p.pos[1]).signum();
                let mut ax = -p.vel[0] / social::TAU_S + social::wall(p.pos[0], half);
                let mut ay = (heading * p.desired - p.vel[1]) / social::TAU_S;
                for &j in &walking {
                    if i != j {
                        let f = social::repulsion(p.pos, heading, self.peds[j].pos);
                        ax += f[0];
                        ay += f[1];
                    }
                }
                [ax, ay]
            })
            .collect();

        let mut finished = vec![false; self.peds.len()];
        for (&i, f) in walking.iter().zip(&forces) {
            let p = &self.peds[i];
            let target = self.stage_target(p.side, p.stage);
            let heading = (target - p.pos[1]).signum();
            let mut vx = p.vel[0] + f[0] * dt;
            // 不倒退走回車道。
            let mut vy = (p.vel[1] + f[1] * dt) * heading;
            vy = vy.max(0.0) * heading;
            let speed = (vx * vx + vy * vy).sqrt();
            let cap = p.desired * social::SPEED_CAP;
            if speed > cap {
                vx *= cap / speed;
                vy *= cap / speed;
            }
            let limit = half - social::RADIUS_M;
            let mut x = (p.pos[0] + vx * dt).clamp(-limit, limit);
            let mut y = p.pos[1] + vy * dt;
            if self.blocked_by_vehicle(p.pos, y) {
                (x, y, vx, vy) = (p.pos[0], p.pos[1], 0.0, 0.0);
            }
            let p = &mut self.peds[i];
            p.pos = [x, y];
            p.vel = [vx, vy];
            if (y - target) * heading >= 0.0 {
                if p.stage >= self.net.refuge_ys.len() {
                    finished[i] = true;
                } else {
                    p.pos[1] = target;
                    p.vel = [0.0, 0.0];
                    p.stage += 1;
                    p.state = PedState::AtRefuge;
                    self.stats.refuge_arrivals += 1;
                }
            }
        }

        let distance = self.net.road_end_y - self.net.road_start_y + 2.0 * CURB_OFFSET_M;
        let now = (self.step + 1) as f64 * dt;
        let stats = &mut self.stats;
        let mut index = 0;
        self.peds.retain(|p| {
            let done = finished[index];
            index += 1;
            if done {
                let travel = now - p.arrived_step as f64 * dt;
                stats.pedestrians_exited += 1;
                stats.pedestrian_delay_sum_s += (travel - distance / p.desired).max(0.0);
            }
            !done
        });
    }
}
