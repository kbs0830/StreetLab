//! 模擬狀態與主迴圈。

use std::collections::{BTreeMap, BTreeSet, VecDeque};

use serde::{Deserialize, Serialize};

use crate::conflict::{Approach, CONFLICT_HALF_M, Party, ZoneTracker, ttc};
use crate::hash::Fnv;
use crate::idm::VehicleKind;
use crate::network::{Direction, Movement};
use crate::pedestrian::{PedState, PedView, Pedestrian};
use crate::rng::Arrivals;
use crate::signal::{Phase, SignalController, steps};
use crate::social;
use crate::vehicle::{Blocker, Vehicle, VehicleView};
use crate::{Network, Scenario, SimError, StreetDesign};

/// [`Simulation::snapshot_into`] 每個 agent 的欄位數：`x, y, vx, vy, kind, state`。
pub const SNAPSHOT_STRIDE: usize = 6;

#[derive(Debug, Clone)]
pub(crate) struct VehicleSource {
    pub direction: Direction,
    pub kind: VehicleKind,
    pub movement: Movement,
    pub arrivals: Arrivals,
}

#[derive(Debug, Clone)]
pub(crate) struct BlockerSource {
    pub lane: usize,
    /// 已發生但車道還沒有空位的佔用次數。
    pub pending: u32,
    pub arrivals: Arrivals,
}

#[derive(Debug, Clone, Default)]
pub(crate) struct Stats {
    pub vehicles_spawned: u64,
    pub vehicles_exited: u64,
    pub vehicle_delay_sum_s: f64,
    pub pedestrians_spawned: u64,
    pub pedestrians_exited: u64,
    pub pedestrian_delay_sum_s: f64,
    pub refuge_arrivals: u64,
    pub pedestrian_violations: u64,
    pub red_entries: u64,
    pub forced_stops: u64,
    pub gap_clamps: u64,
    pub lane_changes: u64,
    pub blockage_events: u64,
    pub collisions: u64,
}

/// 危險衝突門檻（秒）。預設值為模型假設（未查證）。
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Thresholds {
    pub pet_s: f64,
    pub ttc_s: f64,
}

impl Default for Thresholds {
    fn default() -> Self {
        Self {
            pet_s: 1.5,
            ttc_s: 1.5,
        }
    }
}

/// 彙總指標。延滯只計已離場者。
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub time_s: f64,
    pub mean_vehicle_delay_s: f64,
    pub mean_pedestrian_delay_s: f64,
    pub vehicle_throughput_per_h: f64,
    pub pedestrian_throughput_per_h: f64,
    pub vehicles_exited: u64,
    pub pedestrians_exited: u64,
    /// 有記錄的 PET 事件數。
    pub pet_events: u64,
    pub dangerous_pet: u64,
    /// 出現過有限 TTC 的人車配對數。
    pub ttc_encounters: u64,
    pub dangerous_ttc: u64,
    pub collisions: u64,
    pub red_entries: u64,
    pub forced_stops: u64,
    pub gap_clamps: u64,
    pub pedestrian_violations: u64,
    pub refuge_arrivals: u64,
    pub lane_changes: u64,
    pub blockage_events: u64,
}

/// 守恆檢查用：`spawned == present + exited`。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Conservation {
    pub spawned: u64,
    /// 含入口外排隊者。
    pub present: u64,
    pub exited: u64,
}

#[derive(Debug, Clone)]
pub struct Simulation {
    pub(crate) scenario: Scenario,
    pub(crate) net: Network,
    pub(crate) signal: SignalController,
    pub(crate) step: u64,
    pub(crate) next_id: u64,
    pub(crate) vehicles: Vec<Vehicle>,
    pub(crate) queues: Vec<VecDeque<Vehicle>>,
    pub(crate) blockers: Vec<Blocker>,
    pub(crate) peds: Vec<Pedestrian>,
    pub(crate) vehicle_sources: Vec<VehicleSource>,
    pub(crate) blocker_sources: Vec<BlockerSource>,
    pub(crate) ped_sources: [Arrivals; 2],
    pub(crate) stats: Stats,
    zones: Vec<ZoneTracker>,
    /// 目前在各衝突區內的（車道, 是否行人, id）。
    in_zone: BTreeSet<(usize, bool, u64)>,
    pet: Vec<f64>,
    min_ttc: BTreeMap<(u64, u64), f64>,
    hit_pairs: BTreeSet<(u64, u64)>,
}

impl Simulation {
    pub fn new(design: &StreetDesign, scenario: &Scenario) -> Result<Self, SimError> {
        scenario.validate()?;
        let net = Network::build(design, scenario)?;
        let seed = scenario.seed;
        let mut vehicle_sources = Vec::new();
        for (d, (direction, demand)) in [
            (Direction::Forward, scenario.demand.forward),
            (Direction::Backward, scenario.demand.backward),
        ]
        .into_iter()
        .enumerate()
        {
            let flows = [
                (VehicleKind::Car, Movement::Through, demand.car_vph),
                (
                    VehicleKind::Motorcycle,
                    Movement::Through,
                    demand.motorcycle_vph,
                ),
                (VehicleKind::Bus, Movement::Through, demand.bus_vph),
                (VehicleKind::Car, Movement::Turn, demand.turning_vph),
            ];
            for (k, (kind, movement, vph)) in flows.into_iter().enumerate() {
                if vph > 0.0 {
                    // 串流編號只由方向與來源種類決定，和斷面無關。
                    let arrivals = Arrivals::new(seed, (d * 4 + k) as u64, vph);
                    vehicle_sources.push(VehicleSource {
                        direction,
                        kind,
                        movement,
                        arrivals,
                    });
                }
            }
        }
        let blocker_sources = if scenario.curb_blockage_per_h > 0.0 {
            net.lanes
                .iter()
                .enumerate()
                .filter(|(_, l)| l.curbside && !l.has_curb_zone && !l.bus_only)
                .map(|(lane, l)| BlockerSource {
                    lane,
                    pending: 0,
                    arrivals: Arrivals::new(
                        seed,
                        16 + l.direction.index() as u64,
                        scenario.curb_blockage_per_h,
                    ),
                })
                .collect()
        } else {
            Vec::new()
        };
        let ped = scenario.demand.pedestrian;
        Ok(Self {
            signal: SignalController::new(&scenario.signal, scenario.dt_s),
            step: 0,
            next_id: 1,
            vehicles: Vec::new(),
            queues: vec![VecDeque::new(); net.lanes.len()],
            blockers: Vec::new(),
            peds: Vec::new(),
            vehicle_sources,
            blocker_sources,
            ped_sources: [
                Arrivals::new(seed, 32, ped.from_near_per_h),
                Arrivals::new(seed, 33, ped.from_far_per_h),
            ],
            stats: Stats::default(),
            zones: vec![ZoneTracker::default(); net.lanes.len()],
            in_zone: BTreeSet::new(),
            pet: Vec::new(),
            min_ttc: BTreeMap::new(),
            hit_pairs: BTreeSet::new(),
            scenario: scenario.clone(),
            net,
        })
    }

    pub fn network(&self) -> &Network {
        &self.net
    }

    pub fn scenario(&self) -> &Scenario {
        &self.scenario
    }

    pub fn step_count(&self) -> u64 {
        self.step
    }

    pub fn time_s(&self) -> f64 {
        self.step as f64 * self.scenario.dt_s
    }

    /// 下一步使用的號誌時相。
    pub fn phase(&self) -> Phase {
        self.signal.state(self.step).phase
    }

    pub fn is_finished(&self) -> bool {
        self.step >= steps(self.scenario.duration_s, self.scenario.dt_s)
    }

    /// 前進一個 `dtS`。超過 `durationS` 仍可繼續呼叫。
    pub fn step(&mut self) {
        let sig = self.signal.state(self.step);
        self.spawn_pedestrians();
        self.update_blockers();
        self.spawn_vehicles();
        self.change_lanes();
        self.move_vehicles(sig);
        self.move_pedestrians(sig);
        self.step += 1;
        self.observe_conflicts();
    }

    /// 跑到 `durationS`。
    pub fn run(&mut self) {
        while !self.is_finished() {
            self.step();
        }
    }

    fn observe_conflicts(&mut self) {
        let t = self.time_s();
        let cw_half = self.net.crosswalk_width_m / 2.0;
        let mut now: BTreeSet<(usize, bool, u64)> = BTreeSet::new();
        for v in &self.vehicles {
            let l = &self.net.lanes[v.lane];
            if !v.in_bay() && v.s > l.crosswalk_start_s && v.rear() < l.crosswalk_end_s {
                now.insert((v.lane, false, v.id));
            }
        }
        for (li, l) in self.net.lanes.iter().enumerate() {
            for p in &self.peds {
                if (p.pos[1] - l.y_center_m).abs() < CONFLICT_HALF_M {
                    now.insert((li, true, p.id));
                }
            }
        }
        let party = |is_ped: bool| {
            if is_ped {
                Party::Pedestrian
            } else {
                Party::Vehicle
            }
        };
        // 先處理離開，再處理進入。
        for &(lane, is_ped, id) in self.in_zone.difference(&now) {
            self.zones[lane].exit(party(is_ped), id, t);
        }
        for &(lane, is_ped, id) in now.difference(&self.in_zone) {
            if let Some(pet) = self.zones[lane].enter(party(is_ped), id, t) {
                self.pet.push(pet);
            }
        }
        self.in_zone = now;

        for v in &self.vehicles {
            if v.in_bay() {
                continue;
            }
            let l = &self.net.lanes[v.lane];
            if v.rear() >= l.crosswalk_end_s {
                continue;
            }
            let kp = v.params();
            let (a, b) = (l.x_of(v.s), l.x_of(v.rear()));
            let (lo, hi) = (a.min(b), a.max(b));
            for p in &self.peds {
                let dy = p.pos[1] - l.y_center_m;
                // 碰撞：行進中的車身蓋住行人中心。
                if v.v > 0.5
                    && dy.abs() <= kp.width_m / 2.0
                    && p.pos[0] >= lo
                    && p.pos[0] <= hi
                    && p.pos[0].abs() <= cw_half
                    && self.hit_pairs.insert((v.id, p.id))
                {
                    self.stats.collisions += 1;
                }
                if p.state != PedState::Walking {
                    continue;
                }
                // 朝車道中心的速度；遠離者為負，視為不會進入。
                let toward = if dy == 0.0 {
                    p.vel[1].abs()
                } else {
                    -dy.signum() * p.vel[1]
                };
                let car = Approach {
                    distance_m: l.crosswalk_start_s - v.s,
                    speed: v.v,
                    length_m: kp.length_m,
                    zone_m: l.crosswalk_end_s - l.crosswalk_start_s,
                };
                let leaving = dy * p.vel[1] > 0.0;
                let walker = if dy.abs() < CONFLICT_HALF_M && leaving {
                    // 已在區內且正離開：入口在身後。
                    Approach {
                        distance_m: -(CONFLICT_HALF_M + dy.abs()),
                        speed: p.vel[1].abs(),
                        length_m: 2.0 * social::RADIUS_M,
                        zone_m: 2.0 * CONFLICT_HALF_M,
                    }
                } else {
                    Approach {
                        distance_m: dy.abs() - CONFLICT_HALF_M,
                        speed: toward,
                        length_m: 2.0 * social::RADIUS_M,
                        zone_m: 2.0 * CONFLICT_HALF_M,
                    }
                };
                if let Some(value) = ttc(car, walker) {
                    let slot = self.min_ttc.entry((v.id, p.id)).or_insert(value);
                    *slot = slot.min(value);
                }
            }
        }
    }

    pub fn summary(&self, th: &Thresholds) -> Summary {
        let s = &self.stats;
        let t = self.time_s();
        let mean = |sum: f64, n: u64| if n == 0 { 0.0 } else { sum / n as f64 };
        let per_h = |n: u64| if t > 0.0 { n as f64 * 3600.0 / t } else { 0.0 };
        Summary {
            time_s: t,
            mean_vehicle_delay_s: mean(s.vehicle_delay_sum_s, s.vehicles_exited),
            mean_pedestrian_delay_s: mean(s.pedestrian_delay_sum_s, s.pedestrians_exited),
            vehicle_throughput_per_h: per_h(s.vehicles_exited),
            pedestrian_throughput_per_h: per_h(s.pedestrians_exited),
            vehicles_exited: s.vehicles_exited,
            pedestrians_exited: s.pedestrians_exited,
            pet_events: self.pet.len() as u64,
            dangerous_pet: self.pet.iter().filter(|&&v| v < th.pet_s).count() as u64,
            ttc_encounters: self.min_ttc.len() as u64,
            dangerous_ttc: self.min_ttc.values().filter(|&&v| v < th.ttc_s).count() as u64,
            collisions: s.collisions,
            red_entries: s.red_entries,
            forced_stops: s.forced_stops,
            gap_clamps: s.gap_clamps,
            pedestrian_violations: s.pedestrian_violations,
            refuge_arrivals: s.refuge_arrivals,
            lane_changes: s.lane_changes,
            blockage_events: s.blockage_events,
        }
    }

    /// PET 樣本（s），供分布圖。
    pub fn pet_samples(&self) -> &[f64] {
        &self.pet
    }

    /// 各人車配對的最小 TTC（s），依（車 id, 行人 id）排序。
    pub fn ttc_samples(&self) -> impl Iterator<Item = f64> + '_ {
        self.min_ttc.values().copied()
    }

    pub fn vehicle_conservation(&self) -> Conservation {
        Conservation {
            spawned: self.stats.vehicles_spawned,
            present: (self.vehicles.len() + self.queued_count()) as u64,
            exited: self.stats.vehicles_exited,
        }
    }

    pub fn pedestrian_conservation(&self) -> Conservation {
        Conservation {
            spawned: self.stats.pedestrians_spawned,
            present: self.peds.len() as u64,
            exited: self.stats.pedestrians_exited,
        }
    }

    /// 路上的車輛（不含入口外排隊者）。
    pub fn vehicles(&self) -> impl Iterator<Item = VehicleView> + '_ {
        self.vehicles.iter().map(|v| {
            let l = &self.net.lanes[v.lane];
            VehicleView {
                id: v.id,
                kind: v.kind,
                lane: v.lane,
                s: v.s,
                x: l.x_of(v.s),
                y: l.y_center_m,
                speed: v.v,
                length_m: v.params().length_m,
                in_bay: v.in_bay(),
            }
        })
    }

    pub fn pedestrians(&self) -> impl Iterator<Item = PedView> + '_ {
        self.peds.iter().map(|p| PedView {
            id: p.id,
            side: p.side,
            state: p.state,
            stage: p.stage,
            x: p.pos[0],
            y: p.pos[1],
            vx: p.vel[0],
            vy: p.vel[1],
        })
    }

    /// 扁平化輸出（覆寫 `out`），每 [`SNAPSHOT_STRIDE`] 個為一個 agent。
    /// `kind`：0 汽車、1 機車、2 公車、3 行人、4 違停車。
    /// `state`：車輛 0 行駛、1 臨停彎內；行人 0 路緣、1 行走、2 庇護島。
    pub fn snapshot_into(&self, out: &mut Vec<f32>) {
        out.clear();
        for v in self.vehicles() {
            let dir = self.net.lanes[v.lane].direction.sign();
            let kind = v.kind as u8;
            let state = u8::from(v.in_bay);
            out.extend([
                v.x as f32,
                v.y as f32,
                (v.speed * dir) as f32,
                0.0,
                f32::from(kind),
                f32::from(state),
            ]);
        }
        for p in self.pedestrians() {
            let state = match p.state {
                PedState::AtCurb => 0.0,
                PedState::Walking => 1.0,
                PedState::AtRefuge => 2.0,
            };
            out.extend([p.x as f32, p.y as f32, p.vx as f32, p.vy as f32, 3.0, state]);
        }
        for b in &self.blockers {
            let l = &self.net.lanes[b.lane];
            out.extend([l.x_of(b.s) as f32, l.y_center_m as f32, 0.0, 0.0, 4.0, 0.0]);
        }
    }

    /// 目前狀態的指紋，用來比對不同平台或不同次執行是否逐位元一致。
    pub fn state_hash(&self) -> u64 {
        let mut h = Fnv::new();
        h.u64(self.step);
        h.u64(self.next_id);
        for v in self.vehicles.iter().chain(self.queues.iter().flatten()) {
            h.u64(v.id);
            h.u64(v.lane as u64);
            h.f64(v.s);
            h.f64(v.v);
        }
        for p in &self.peds {
            h.u64(p.id);
            h.u64(p.stage as u64);
            p.pos.iter().chain(&p.vel).for_each(|&x| h.f64(x));
        }
        for b in &self.blockers {
            h.u64(b.lane as u64);
            h.f64(b.s);
        }
        self.blocker_sources
            .iter()
            .for_each(|b| h.u64(u64::from(b.pending)));
        let s = &self.stats;
        for n in [
            s.vehicles_spawned,
            s.vehicles_exited,
            s.pedestrians_spawned,
            s.pedestrians_exited,
            s.refuge_arrivals,
            s.pedestrian_violations,
            s.red_entries,
            s.forced_stops,
            s.gap_clamps,
            s.lane_changes,
            s.collisions,
        ] {
            h.u64(n);
        }
        h.f64(s.vehicle_delay_sum_s);
        h.f64(s.pedestrian_delay_sum_s);
        self.pet.iter().for_each(|&v| h.f64(v));
        self.min_ttc.values().for_each(|&v| h.f64(v));
        h.0
    }
}
