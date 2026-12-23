//! 車輛：到達、進場、號誌反應、禮讓、換道、公車停靠、路邊佔用。

use std::collections::VecDeque;

use serde::Serialize;

use crate::idm::{self, IdmParams, VehicleKind};
use crate::mobil;
use crate::network::{Direction, Movement};
use crate::signal::{Phase, SignalState, steps};
use crate::sim::Simulation;
use crate::social;

/// 黃燈時願意煞停的最大減速度（m/s²）。模型假設（未查證）。
const YELLOW_STOP_DECEL: f64 = 3.0;
/// 駕駛為行人緊急煞車的上限（m/s²）；超過就煞不住。模型假設（未查證）。
const YIELD_MAX_DECEL: f64 = 6.0;
/// 轉彎車期望速度（m/s）。模型假設（未查證）。
const TURN_SPEED: f64 = 5.0;
/// 停止線前這段距離起、到車尾離開行穿線前不換道。
const NO_CHANGE_ZONE_M: f64 = 10.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum YellowChoice {
    Undecided,
    Go,
    Stop,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum StopState {
    /// 不需停靠或已完成。
    None,
    Pending,
    /// 在車道上停靠（擋住後車）。
    InLane(u64),
    /// 停在臨停彎內（不占車道）。
    InBay(u64),
}

#[derive(Debug, Clone)]
pub(crate) struct Vehicle {
    pub id: u64,
    pub kind: VehicleKind,
    pub lane: usize,
    /// 車頭位置。
    pub s: f64,
    pub v: f64,
    pub accel: f64,
    pub arrived_step: u64,
    pub yellow: YellowChoice,
    pub stop: StopState,
    pub cooldown_until: u64,
    pub dwell_steps: u64,
}

impl Vehicle {
    pub fn params(&self) -> IdmParams {
        self.kind.params()
    }

    pub fn rear(&self) -> f64 {
        self.s - self.params().length_m
    }

    pub fn in_bay(&self) -> bool {
        matches!(self.stop, StopState::InBay(_))
    }

    fn stationary(&self) -> bool {
        matches!(self.stop, StopState::InLane(_) | StopState::InBay(_))
    }
}

/// 違停／卸貨車：靜止障礙物，不計入車輛統計。
#[derive(Debug, Clone, Copy)]
pub(crate) struct Blocker {
    pub lane: usize,
    pub s: f64,
    pub until: u64,
}

impl Blocker {
    pub const LENGTH_M: f64 = 4.5;
}

/// 對外唯讀的車輛狀態。
#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VehicleView {
    pub id: u64,
    pub kind: VehicleKind,
    pub lane: usize,
    /// 車頭沿車道的位置。
    pub s: f64,
    /// 車頭的 x（行穿線中心為 0）。
    pub x: f64,
    pub y: f64,
    pub speed: f64,
    pub length_m: f64,
    /// 停靠在臨停彎內，不占車道。
    pub in_bay: bool,
}

/// 車道上的一個占用者，依位置排序。
#[derive(Debug, Clone, Copy)]
pub(crate) struct Occupant {
    pub s: f64,
    pub rear: f64,
    pub v: f64,
    /// `None` 為違停車。
    pub vehicle: Option<usize>,
}

impl Simulation {
    pub(crate) fn desired_speed(&self, kind: VehicleKind, lane: usize) -> f64 {
        let limit = (self.scenario.speed_limit_kmh / 3.6).min(kind.params().max_speed);
        match self.net.lanes[lane].movement {
            Movement::Through => limit,
            Movement::Turn => limit.min(TURN_SPEED),
        }
    }

    /// 每條車道的占用者，由前到後。
    pub(crate) fn occupancy(&self) -> Vec<Vec<Occupant>> {
        let mut lanes: Vec<Vec<Occupant>> = vec![Vec::new(); self.net.lanes.len()];
        for (i, v) in self.vehicles.iter().enumerate() {
            if !v.in_bay() {
                lanes[v.lane].push(Occupant {
                    s: v.s,
                    rear: v.rear(),
                    v: v.v,
                    vehicle: Some(i),
                });
            }
        }
        for b in &self.blockers {
            lanes[b.lane].push(Occupant {
                s: b.s,
                rear: b.s - Blocker::LENGTH_M,
                v: 0.0,
                vehicle: None,
            });
        }
        for lane in &mut lanes {
            lane.sort_by(|a, b| b.s.total_cmp(&a.s).then(a.vehicle.cmp(&b.vehicle)));
        }
        lanes
    }

    pub(crate) fn spawn_vehicles(&mut self) {
        let t = self.time_s();
        for i in 0..self.vehicle_sources.len() {
            while self.vehicle_sources[i].arrivals.due(t) {
                let (dir, kind, movement) = {
                    let s = &self.vehicle_sources[i];
                    (s.direction, s.kind, s.movement)
                };
                let Some(lane) = self.pick_entry_lane(dir, kind, movement) else {
                    continue;
                };
                let stop = match self.bus_stop_lane(dir) {
                    Some(stop_lane) if kind == VehicleKind::Bus && stop_lane == lane => {
                        StopState::Pending
                    }
                    _ => StopState::None,
                };
                let vehicle = Vehicle {
                    id: self.next_id,
                    kind,
                    lane,
                    s: 0.0,
                    v: 0.0,
                    accel: 0.0,
                    arrived_step: self.step,
                    yellow: YellowChoice::Undecided,
                    stop,
                    cooldown_until: 0,
                    dwell_steps: 0,
                };
                self.next_id += 1;
                self.stats.vehicles_spawned += 1;
                self.queues[lane].push_back(vehicle);
            }
        }
        self.insert_queued();
    }

    /// 公車停靠的車道：公車道優先，否則路邊車道。
    fn bus_stop_lane(&self, dir: Direction) -> Option<usize> {
        self.scenario.bus_stop_before_line_m?;
        let through = |l: &crate::Lane| l.direction == dir && l.movement == Movement::Through;
        let lanes = &self.net.lanes;
        (0..lanes.len())
            .filter(|&i| through(&lanes[i]))
            .find(|&i| lanes[i].bus_only && lanes[i].curbside)
            .or_else(|| (0..lanes.len()).find(|&i| through(&lanes[i]) && lanes[i].bus_only))
            .or_else(|| (0..lanes.len()).find(|&i| through(&lanes[i]) && lanes[i].curbside))
    }

    fn pick_entry_lane(
        &self,
        dir: Direction,
        kind: VehicleKind,
        movement: Movement,
    ) -> Option<usize> {
        let lanes = &self.net.lanes;
        let candidates = || {
            (0..lanes.len())
                .filter(move |&i| lanes[i].direction == dir && lanes[i].movement == movement)
        };
        if kind == VehicleKind::Bus {
            if let Some(stop) = self.bus_stop_lane(dir) {
                return Some(stop);
            }
            if let Some(bus) = candidates().find(|&i| lanes[i].bus_only) {
                return Some(bus);
            }
        }
        // 排隊最短者；同長度取進場處車輛最少、索引最小。
        candidates()
            .filter(|&i| kind == VehicleKind::Bus || !lanes[i].bus_only)
            .min_by_key(|&i| {
                let on_lane = self.vehicles.iter().filter(|v| v.lane == i).count();
                (self.queues[i].len(), on_lane, i)
            })
    }

    fn insert_queued(&mut self) {
        for lane in 0..self.queues.len() {
            let Some(front) = self.queues[lane].front() else {
                continue;
            };
            let p = front.params();
            let v0 = self.desired_speed(front.kind, lane);
            let last = self
                .vehicles
                .iter()
                .filter(|v| v.lane == lane && !v.in_bay())
                .map(|v| (v.rear(), v.v))
                .chain(
                    self.blockers
                        .iter()
                        .filter(|b| b.lane == lane)
                        .map(|b| (b.s - Blocker::LENGTH_M, 0.0)),
                )
                .min_by(|a, b| a.0.total_cmp(&b.0));
            let speed = match last {
                None => v0,
                Some((rear, lead_v)) => {
                    let v = v0.min(lead_v);
                    if rear < p.min_gap_m + v * p.time_headway_s {
                        continue;
                    }
                    v
                }
            };
            let mut vehicle = self.queues[lane].pop_front().expect("剛確認過有車");
            vehicle.v = speed;
            self.vehicles.push(vehicle);
        }
    }

    pub(crate) fn update_blockers(&mut self) {
        self.blockers.retain(|b| b.until > self.step);
        let t = self.time_s();
        for i in 0..self.blocker_sources.len() {
            let lane = self.blocker_sources[i].lane;
            while self.blocker_sources[i].arrivals.due(t) {
                self.blocker_sources[i].pending += 1;
            }
            if self.blocker_sources[i].pending == 0 {
                continue;
            }
            let u = self.blocker_sources[i].arrivals.stream.uniform();
            let max_s = self.net.lanes[lane].stop_line_s - 10.0;
            let s = 15.0 + u * (max_s - 15.0).max(0.0);
            // 後車來得及舒適煞停時才出現，否則下一步換個位置再試。
            if self.lane_space_free(lane, s - Blocker::LENGTH_M, s, None, 1.0) {
                let until =
                    self.step + steps(self.scenario.curb_blockage_duration_s, self.scenario.dt_s);
                self.blockers.push(Blocker { lane, s, until });
                self.blocker_sources[i].pending -= 1;
                self.stats.blockage_events += 1;
            }
        }
    }

    /// `[rear, front]` 是否空著，且後方車輛留有 `gap_share` 倍最小間距、能以 2 m/s² 停下。
    fn lane_space_free(
        &self,
        lane: usize,
        rear: f64,
        front: f64,
        skip: Option<usize>,
        gap_share: f64,
    ) -> bool {
        let clear_of_vehicles = self.vehicles.iter().enumerate().all(|(i, v)| {
            if Some(i) == skip || v.lane != lane || v.in_bay() {
                return true;
            }
            let gap_ahead = v.rear() - front;
            let gap_behind = rear - v.s;
            gap_ahead >= 0.5 || gap_behind >= gap_share * v.params().min_gap_m + v.v * v.v / 4.0
        });
        clear_of_vehicles
            && self.blockers.iter().all(|b| {
                b.lane != lane || b.s - Blocker::LENGTH_M >= front + 1.0 || b.s <= rear - 1.0
            })
    }

    /// 號誌要求車輛停在停止線時回傳 `true`，同時更新黃燈抉擇。
    fn must_stop_at_line(&mut self, i: usize, sig: SignalState) -> bool {
        let lane = &self.net.lanes[self.vehicles[i].lane];
        let distance = lane.stop_line_s - self.vehicles[i].s;
        let movement = lane.movement;
        if distance < -1e-9 {
            return false;
        }
        let dt = self.scenario.dt_s;
        if movement == Movement::Turn {
            // 清道時相快結束、趕不上越線的轉彎車停下。
            let v = self.vehicles[i].v.max(1.5);
            let too_late =
                sig.phase == Phase::PedClearance && distance > v * sig.remaining as f64 * dt;
            return !self.signal.turn_released(sig) || too_late;
        }
        let veh = &mut self.vehicles[i];
        match sig.phase {
            Phase::VehicleGreen => {
                veh.yellow = YellowChoice::Undecided;
                false
            }
            Phase::VehicleYellow => {
                let reachable = distance <= veh.v * sig.remaining as f64 * dt;
                if veh.yellow == YellowChoice::Undecided {
                    let needed = veh.v * veh.v / (2.0 * distance.max(0.01));
                    veh.yellow = if needed > YELLOW_STOP_DECEL && reachable {
                        YellowChoice::Go
                    } else {
                        YellowChoice::Stop
                    };
                }
                // 預定通過但已趕不上（被前車拖慢），改為停車。
                if veh.yellow == YellowChoice::Go && !reachable {
                    veh.yellow = YellowChoice::Stop;
                }
                veh.yellow == YellowChoice::Stop
            }
            _ => true,
        }
    }

    /// 車道上是否有人（或即將走進來）需要禮讓。
    fn pedestrian_claims_lane(&self, lane: usize) -> bool {
        let l = &self.net.lanes[lane];
        let half = l.width_m / 2.0;
        let horizon = self.scenario.driver_yield_horizon_s;
        self.peds.iter().any(|p| {
            let offset = p.pos[1] - l.y_center_m;
            if offset.abs() < half {
                return true;
            }
            let toward = -offset * p.vel[1];
            toward > 0.0 && (offset.abs() - half) <= p.vel[1].abs() * horizon
        })
    }

    /// 車頭正前方、車身寬度內最近行人的淨距離。
    fn pedestrian_ahead(&self, i: usize) -> Option<f64> {
        let v = &self.vehicles[i];
        let l = &self.net.lanes[v.lane];
        let front = l.x_of(v.s);
        let half = v.params().width_m / 2.0 + social::RADIUS_M;
        self.peds
            .iter()
            .filter(|p| (p.pos[1] - l.y_center_m).abs() <= half)
            .map(|p| (p.pos[0] - front) * l.direction.sign() - social::RADIUS_M)
            .filter(|d| *d > 0.0)
            .min_by(f64::total_cmp)
    }

    pub(crate) fn move_vehicles(&mut self, sig: SignalState) {
        let dt = self.scenario.dt_s;
        let claims: Vec<bool> = (0..self.net.lanes.len())
            .map(|l| self.pedestrian_claims_lane(l))
            .collect();
        let occupancy = self.occupancy();
        let stop_at_line: Vec<bool> = (0..self.vehicles.len())
            .map(|i| self.must_stop_at_line(i, sig))
            .collect();

        let mut merging = vec![Vec::new(); self.net.lanes.len()];
        for v in &self.vehicles {
            if matches!(v.stop, StopState::InBay(until) if self.step >= until) {
                merging[v.lane].push(v.rear());
            }
        }

        // 先用同一時刻的狀態算出所有加速度。
        for lane in &occupancy {
            for (rank, occ) in lane.iter().enumerate() {
                let Some(i) = occ.vehicle else { continue };
                let v = &self.vehicles[i];
                let p = v.params();
                let l = &self.net.lanes[v.lane];
                let v0 = self.desired_speed(v.kind, v.lane);
                let leader = rank.checked_sub(1).map(|r| (lane[r].rear - v.s, lane[r].v));
                let mut a = idm::acceleration(&p, v0, v.v, leader);
                // 虛擬障礙物：停止線、行人、公車站。
                let mut obstacle = |at: f64| {
                    a = a.min(idm::acceleration(&p, v0, v.v, Some((at - v.s, 0.0))));
                };
                if stop_at_line[i] {
                    obstacle(l.stop_line_s);
                }
                if claims[v.lane] && v.s <= l.crosswalk_start_s {
                    let at = if v.s <= l.stop_line_s {
                        l.stop_line_s
                    } else {
                        l.crosswalk_start_s
                    };
                    let distance = at - v.s;
                    // 停在線上（距離 0）的靜止車也要繼續等。
                    if v.v * v.v <= 2.0 * YIELD_MAX_DECEL * distance.max(0.0) {
                        obstacle(at);
                    }
                }
                // 正前方車身寬度內有行人：不論煞不煞得住都全力煞車。
                if let Some(distance) = self.pedestrian_ahead(i) {
                    // 行人點已扣半徑，直接當淨間距。
                    obstacle(v.s + distance);
                }
                // 停靠完畢、等著併回車道的公車：來得及舒適煞停的後車讓它。
                for &rear in &merging[v.lane] {
                    let distance = rear - v.s;
                    if distance >= 0.0 && v.v * v.v <= 4.0 * distance {
                        obstacle(rear);
                    }
                }
                if v.stop == StopState::Pending {
                    let at = self.bus_stop_s(v.lane);
                    obstacle(at);
                }
                self.vehicles[i].accel = if v.stationary() { 0.0 } else { a };
            }
        }

        // 由前到後更新位置，保證不重疊。
        for lane in &occupancy {
            let mut ahead: Option<(f64, f64)> = None; // 前車更新後的（車尾, 速度）
            for occ in lane {
                let Some(i) = occ.vehicle else {
                    ahead = Some((occ.rear, 0.0));
                    continue;
                };
                let stop_line = self.net.lanes[self.vehicles[i].lane].stop_line_s;
                let movement = self.net.lanes[self.vehicles[i].lane].movement;
                let veh = &mut self.vehicles[i];
                let old_s = veh.s;
                if !veh.stationary() {
                    let (dx, v) = idm::advance(veh.v, veh.accel, dt);
                    veh.s += dx;
                    veh.v = v;
                    // 紅燈不可越線。
                    if stop_at_line[i] && old_s <= stop_line && veh.s > stop_line {
                        veh.s = stop_line;
                        veh.v = 0.0;
                        self.stats.forced_stops += 1;
                    }
                    if let Some((rear, lead_v)) = ahead
                        && veh.s > rear
                    {
                        veh.s = rear.max(old_s);
                        veh.v = veh.v.min(lead_v);
                        self.stats.gap_clamps += 1;
                    }
                }
                if old_s <= stop_line && veh.s > stop_line {
                    let legal = match movement {
                        Movement::Turn => self.signal.turn_released(sig),
                        Movement::Through => {
                            matches!(sig.phase, Phase::VehicleGreen | Phase::VehicleYellow)
                        }
                    };
                    if !legal {
                        self.stats.red_entries += 1;
                    }
                }
                ahead = Some((veh.rear(), veh.v));
            }
        }
        self.update_bus_stops();
        self.remove_exited();
    }

    fn bus_stop_s(&self, lane: usize) -> f64 {
        self.net.lanes[lane].stop_line_s - self.scenario.bus_stop_before_line_m.unwrap_or(0.0)
    }

    fn update_bus_stops(&mut self) {
        let dwell = steps(self.scenario.bus_dwell_s, self.scenario.dt_s);
        for i in 0..self.vehicles.len() {
            match self.vehicles[i].stop {
                StopState::Pending => {
                    let v = &self.vehicles[i];
                    let distance = self.bus_stop_s(v.lane) - v.s;
                    if v.v < 0.2 && distance <= v.params().min_gap_m + 1.0 {
                        let lane = v.lane;
                        let bay_busy = self.vehicles.iter().any(|o| o.lane == lane && o.in_bay());
                        let until = self.step + dwell;
                        self.vehicles[i].v = 0.0;
                        self.vehicles[i].dwell_steps = dwell;
                        self.vehicles[i].stop = if self.net.lanes[lane].has_curb_zone && !bay_busy {
                            StopState::InBay(until)
                        } else {
                            StopState::InLane(until)
                        };
                    }
                }
                StopState::InLane(until) if self.step >= until => {
                    self.vehicles[i].stop = StopState::None
                }
                StopState::InBay(until) if self.step >= until => {
                    let v = &self.vehicles[i];
                    if self.lane_space_free(v.lane, v.rear(), v.s, Some(i), 0.5) {
                        self.vehicles[i].stop = StopState::None;
                    }
                }
                _ => {}
            }
        }
    }

    fn remove_exited(&mut self) {
        let dt = self.scenario.dt_s;
        let now = (self.step + 1) as f64 * dt;
        let lanes = &self.net.lanes;
        let speeds: Vec<f64> = self
            .vehicles
            .iter()
            .map(|v| self.desired_speed(v.kind, v.lane))
            .collect();
        let stats = &mut self.stats;
        let mut index = 0;
        self.vehicles.retain(|v| {
            let v0 = speeds[index];
            index += 1;
            let length = lanes[v.lane].length_m;
            if v.s <= length {
                return true;
            }
            let travel = now - v.arrived_step as f64 * dt;
            let delay = travel - length / v0 - v.dwell_steps as f64 * dt;
            stats.vehicles_exited += 1;
            stats.vehicle_delay_sum_s += delay.max(0.0);
            false
        });
    }

    /// MOBIL。依車輛 id 順序逐一決定，後決定者看得到前面的換道結果。
    pub(crate) fn change_lanes(&mut self) {
        let mut order: Vec<usize> = (0..self.vehicles.len()).collect();
        order.sort_by_key(|&i| self.vehicles[i].id);
        for i in order {
            let v = &self.vehicles[i];
            let lane = &self.net.lanes[v.lane];
            if self.step < v.cooldown_until
                || v.stop != StopState::None
                || lane.movement != Movement::Through
                || (lane.bus_only && v.kind == VehicleKind::Bus)
                // 停止線前到整車離開行穿線之間不換道。
                || (v.s > lane.stop_line_s - NO_CHANGE_ZONE_M && v.rear() <= lane.crosswalk_end_s)
                || lane.neighbors.is_empty()
            {
                continue;
            }
            let mut best: Option<(f64, usize)> = None;
            for &target in &lane.neighbors {
                if self.net.lanes[target].bus_only && v.kind != VehicleKind::Bus {
                    continue;
                }
                if let Some(g) = self.lane_change_gain(i, target)
                    && best.is_none_or(|(b, _)| g > b)
                {
                    best = Some((g, target));
                }
            }
            if let Some((_, target)) = best {
                let cooldown = steps(mobil::COOLDOWN_S, self.scenario.dt_s);
                let v = &mut self.vehicles[i];
                v.lane = target;
                v.cooldown_until = self.step + cooldown;
                self.stats.lane_changes += 1;
            }
        }
    }

    /// 車道中位於 `s` 前方最近與後方最近的占用者（不含自己）。
    fn neighbors_in(
        &self,
        lane: usize,
        s: f64,
        skip: usize,
    ) -> (Option<Occupant>, Option<Occupant>) {
        let vehicles = self
            .vehicles
            .iter()
            .enumerate()
            .filter(|(i, v)| *i != skip && v.lane == lane && !v.in_bay())
            .map(|(i, v)| Occupant {
                s: v.s,
                rear: v.rear(),
                v: v.v,
                vehicle: Some(i),
            });
        let blockers = self
            .blockers
            .iter()
            .filter(|b| b.lane == lane)
            .map(|b| Occupant {
                s: b.s,
                rear: b.s - Blocker::LENGTH_M,
                v: 0.0,
                vehicle: None,
            });
        let mut ahead: Option<Occupant> = None;
        let mut behind: Option<Occupant> = None;
        for o in vehicles.chain(blockers) {
            if o.s >= s {
                if ahead.is_none_or(|a| o.s < a.s) {
                    ahead = Some(o);
                }
            } else if behind.is_none_or(|b| o.s > b.s) {
                behind = Some(o);
            }
        }
        (ahead, behind)
    }

    fn lane_change_gain(&self, i: usize, target: usize) -> Option<f64> {
        let v = &self.vehicles[i];
        let p = v.params();
        let v0 = self.desired_speed(v.kind, v.lane);
        let (old_lead, old_follow) = self.neighbors_in(v.lane, v.s, i);
        let (new_lead, new_follow) = self.neighbors_in(target, v.s, i);
        // 實體空間：前後都要有淨間距。
        if new_lead.is_some_and(|o| o.rear - v.s < p.min_gap_m / 2.0)
            || new_follow.is_some_and(|o| v.rear() - o.s < p.min_gap_m / 2.0)
        {
            return None;
        }
        let own = |lead: Option<Occupant>| {
            idm::acceleration(&p, v0, v.v, lead.map(|o| (o.rear - v.s, o.v)))
        };
        let follower = |f: Option<Occupant>, lead: Option<(f64, f64)>| {
            let idx = f?.vehicle?;
            let w = &self.vehicles[idx];
            if w.stationary() {
                return None;
            }
            let lead = lead.map(|(rear, speed)| (rear - w.s, speed));
            Some(idm::acceleration(
                &w.params(),
                self.desired_speed(w.kind, w.lane),
                w.v,
                lead,
            ))
        };
        let me = Some((v.rear(), v.v));
        let ahead = |o: Option<Occupant>| o.map(|o| (o.rear, o.v));
        let acc = mobil::Accelerations {
            own_before: own(old_lead),
            own_after: own(new_lead),
            old_follower_before: follower(old_follow, me).unwrap_or(0.0),
            old_follower_after: follower(old_follow, ahead(old_lead)).unwrap_or(0.0),
            new_follower_before: follower(new_follow, ahead(new_lead)).unwrap_or(0.0),
            new_follower_after: follower(new_follow, me).unwrap_or(0.0),
        };
        mobil::gain(&acc)
    }

    /// 尚在入口外排隊的車輛數。
    pub(crate) fn queued_count(&self) -> usize {
        self.queues.iter().map(VecDeque::len).sum()
    }
}
