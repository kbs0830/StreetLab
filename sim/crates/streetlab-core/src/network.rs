//! 斷面 → 車道與行人穿越段。
//!
//! 座標：x 沿街道，y 橫向（0 = 斷面左側第一個元件的外緣）。
//!
//! **車道方向是模型假設**（輸入資料沒有方向）：
//! 1. 若有庇護島兩側都有車道，以最靠近車道範圍中央的那座島中心為分向線；
//!    否則以最外側兩條車道外緣的中點分向。
//! 2. 靠右行駛時，分向線以上（y 較大）為順向（+x），以下為逆向；靠左行駛相反。
//! 3. 車道中心剛好落在分向線上時視為順向。只有一條車道即為單行道。
//! 4. `directionOverrides` 可逐一覆寫。

use serde::{Deserialize, Serialize};

use crate::{Scenario, SegmentKind, SimError, StreetDesign, TrafficSide};

/// 停止線退縮於行穿線前的距離。模型假設（未查證）。
pub const STOP_LINE_SETBACK_M: f64 = 2.0;
/// 轉彎車專用路徑：停止線前的長度與行穿線後的長度。
const TURN_APPROACH_M: f64 = 20.0;
const TURN_EXIT_M: f64 = 15.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Direction {
    /// +x
    Forward,
    /// -x
    Backward,
}

impl Direction {
    pub fn sign(self) -> f64 {
        match self {
            Self::Forward => 1.0,
            Self::Backward => -1.0,
        }
    }

    pub(crate) fn index(self) -> usize {
        match self {
            Self::Forward => 0,
            Self::Backward => 1,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum Movement {
    Through,
    /// 假想路口轉彎車的獨立路徑，在行人時相通過行穿線。
    Turn,
}

/// 一條一維車道。位置 `s` 為沿行車方向從入口起算的距離。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Lane {
    pub segment_index: usize,
    pub direction: Direction,
    pub movement: Movement,
    pub bus_only: bool,
    pub y_center_m: f64,
    pub width_m: f64,
    pub length_m: f64,
    pub stop_line_s: f64,
    pub crosswalk_start_s: f64,
    pub crosswalk_end_s: f64,
    /// 同方向的相鄰車道（可換道）。
    pub neighbors: Vec<usize>,
    /// 是否為該方向最外側（路邊）車道。
    pub curbside: bool,
    /// 外側是否有臨停彎。
    pub has_curb_zone: bool,
}

impl Lane {
    /// `s` → x 座標（行穿線中心在 x = 0）。
    pub fn x_of(&self, s: f64) -> f64 {
        let center = (self.crosswalk_start_s + self.crosswalk_end_s) / 2.0;
        (s - center) * self.direction.sign()
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Network {
    pub lanes: Vec<Lane>,
    /// 車行範圍兩緣。
    pub road_start_y: f64,
    pub road_end_y: f64,
    /// 可停等庇護島的中心 y（由小到大）。穿越段數 = 數量 + 1。
    pub refuge_ys: Vec<f64>,
    pub split_y: f64,
    pub crosswalk_width_m: f64,
    /// 本次建網用到的假設（給 UI 直接顯示）。
    pub assumptions: Vec<String>,
}

impl Network {
    pub fn crossing_stages(&self) -> usize {
        self.refuge_ys.len() + 1
    }

    pub fn build(design: &StreetDesign, sc: &Scenario) -> Result<Self, SimError> {
        design.validate()?;
        let mut spans = Vec::with_capacity(design.segments.len());
        let mut y = 0.0;
        for seg in &design.segments {
            spans.push((y, y + seg.width_m));
            y += seg.width_m;
        }
        let segs = &design.segments;
        let travel: Vec<usize> = (0..segs.len())
            .filter(|&i| segs[i].kind.is_simulated_lane())
            .collect();
        let roadway: Vec<usize> = (0..segs.len())
            .filter(|&i| segs[i].kind.is_roadway())
            .collect();
        let (Some(&first), Some(&last)) = (roadway.first(), roadway.last()) else {
            return Err(SimError::Unsimulatable(
                "斷面沒有任何車行元件，沒有可穿越的車道".into(),
            ));
        };
        if travel.is_empty() {
            return Err(SimError::Unsimulatable("斷面沒有汽機車道或公車道".into()));
        }

        let mut assumptions = vec![
            "車道方向由分向線推定（輸入資料沒有方向）".to_string(),
            "模擬路段中段的號誌化行穿線，非實測結果".to_string(),
        ];

        let lo = spans[travel[0]].0;
        let hi = spans[*travel.last().expect("travel 非空")].1;
        let mid = (lo + hi) / 2.0;
        let mut split = mid;
        let mut best = f64::INFINITY;
        for (i, seg) in segs.iter().enumerate() {
            let c = (spans[i].0 + spans[i].1) / 2.0;
            if seg.kind == SegmentKind::RefugeIsland && c > lo && c < hi && (c - mid).abs() < best {
                best = (c - mid).abs();
                split = c;
            }
        }
        assumptions.push(format!("分向線位於 y = {split:.2} m"));

        let refuge_ys: Vec<f64> = (first..=last)
            .filter(|&i| {
                segs[i].kind == SegmentKind::RefugeIsland
                    && segs[i].width_m >= sc.usable_refuge_min_m
            })
            .map(|i| (spans[i].0 + spans[i].1) / 2.0)
            .collect();

        let center = sc.road_length_m / 2.0;
        let half_cw = sc.crosswalk_width_m / 2.0;
        let mut lanes: Vec<Lane> = travel
            .iter()
            .map(|&i| {
                let c = (spans[i].0 + spans[i].1) / 2.0;
                let upper = c >= split - 1e-9;
                let auto = if upper == (sc.traffic_side == TrafficSide::Right) {
                    Direction::Forward
                } else {
                    Direction::Backward
                };
                Lane {
                    segment_index: i,
                    direction: sc
                        .direction_overrides
                        .get(&segs[i].id)
                        .copied()
                        .unwrap_or(auto),
                    movement: Movement::Through,
                    bus_only: segs[i].kind == SegmentKind::BusLane,
                    y_center_m: c,
                    width_m: segs[i].width_m,
                    length_m: sc.road_length_m,
                    stop_line_s: center - half_cw - STOP_LINE_SETBACK_M,
                    crosswalk_start_s: center - half_cw,
                    crosswalk_end_s: center + half_cw,
                    neighbors: Vec::new(),
                    curbside: false,
                    has_curb_zone: false,
                }
            })
            .collect();

        for a in 0..lanes.len() {
            let neighbors = (0..lanes.len())
                .filter(|&b| {
                    lanes[a].segment_index.abs_diff(lanes[b].segment_index) == 1
                        && lanes[a].direction == lanes[b].direction
                })
                .collect();
            lanes[a].neighbors = neighbors;
        }

        // 每個方向的路邊車道：離分向線最遠者。
        for dir in [Direction::Forward, Direction::Backward] {
            let outer = (0..lanes.len())
                .filter(|&i| lanes[i].direction == dir)
                .max_by(|&a, &b| {
                    (lanes[a].y_center_m - split)
                        .abs()
                        .total_cmp(&(lanes[b].y_center_m - split).abs())
                });
            let Some(o) = outer else {
                assumptions.push(format!("{dir:?} 方向沒有車道，該方向的車流需求略過"));
                continue;
            };
            lanes[o].curbside = true;
            let idx = lanes[o].segment_index;
            let beyond = if lanes[o].y_center_m >= split {
                idx + 1..segs.len()
            } else {
                0..idx
            };
            lanes[o].has_curb_zone = segs[beyond].iter().any(|s| s.kind == SegmentKind::CurbZone);

            if lanes
                .iter()
                .filter(|l| l.direction == dir && l.movement == Movement::Through)
                .all(|l| l.bus_only)
            {
                assumptions.push(format!("{dir:?} 方向只有公車道，汽機車需求略過"));
            }
            let turning = match dir {
                Direction::Forward => sc.demand.forward.turning_vph,
                Direction::Backward => sc.demand.backward.turning_vph,
            };
            if turning > 0.0 {
                let cw_start = TURN_APPROACH_M + STOP_LINE_SETBACK_M;
                let cw_end = cw_start + sc.crosswalk_width_m;
                let base = lanes[o].clone();
                lanes.push(Lane {
                    movement: Movement::Turn,
                    bus_only: false,
                    length_m: cw_end + TURN_EXIT_M,
                    stop_line_s: TURN_APPROACH_M,
                    crosswalk_start_s: cw_start,
                    crosswalk_end_s: cw_end,
                    neighbors: Vec::new(),
                    curbside: false,
                    ..base
                });
                assumptions.push("轉彎車以獨立路徑模擬，不與直行車互動".to_string());
            }
        }

        if segs.iter().any(|s| s.kind == SegmentKind::LrtLane) {
            assumptions.push("輕軌車輛未模擬，輕軌道僅計入穿越距離".to_string());
        }
        if segs.iter().any(|s| {
            matches!(
                s.kind,
                SegmentKind::BikeLaneProtected | SegmentKind::BikeLanePainted
            )
        }) {
            assumptions.push("自行車未模擬，自行車道僅計入穿越距離".to_string());
        }

        Ok(Self {
            lanes,
            road_start_y: spans[first].0,
            road_end_y: spans[last].1,
            refuge_ys,
            split_y: split,
            crosswalk_width_m: sc.crosswalk_width_m,
            assumptions,
        })
    }
}
