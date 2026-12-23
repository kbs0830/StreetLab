//! 模擬情境。所有預設值都是「模型假設（未查證）」，清單見 `sim/README.md`。

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{Direction, SignalPlan, SimError};

/// 行車方向慣例。
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum TrafficSide {
    /// 靠右行駛（台灣、荷蘭）。
    #[default]
    Right,
    /// 靠左行駛（日本）。
    Left,
}

/// 單一行車方向的需求（輛／小時，整個方向合計）。
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct DirectionDemand {
    pub car_vph: f64,
    pub motorcycle_vph: f64,
    pub bus_vph: f64,
    /// 假想路口轉彎車（在行人時相穿過行穿線），預設 0。
    pub turning_vph: f64,
}

impl Default for DirectionDemand {
    fn default() -> Self {
        Self {
            car_vph: 300.0,
            motorcycle_vph: 300.0,
            bus_vph: 12.0,
            turning_vph: 0.0,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct PedestrianDemand {
    /// 由斷面 y = 0 側出發（人／小時）。
    pub from_near_per_h: f64,
    /// 由另一側出發。
    pub from_far_per_h: f64,
    /// 高齡者比例（步速 0.8 m/s），其餘 1.2 m/s。
    pub senior_share: f64,
    /// 會在紅燈時自行判斷空檔穿越的比例。
    pub violation_share: f64,
}

impl Default for PedestrianDemand {
    fn default() -> Self {
        Self {
            from_near_per_h: 300.0,
            from_far_per_h: 300.0,
            senior_share: 0.15,
            violation_share: 0.0,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct Demand {
    pub forward: DirectionDemand,
    pub backward: DirectionDemand,
    pub pedestrian: PedestrianDemand,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct Scenario {
    pub seed: u64,
    pub duration_s: f64,
    pub dt_s: f64,
    /// 模擬路段長度；行穿線固定在正中央。
    pub road_length_m: f64,
    pub crosswalk_width_m: f64,
    pub speed_limit_kmh: f64,
    pub traffic_side: TrafficSide,
    /// 以元件 id 覆寫車道方向（自動規則見 [`crate::network`]）。
    pub direction_overrides: BTreeMap<String, Direction>,
    /// 庇護島要多寬才算可停等。預設取《市區道路及附屬工程設計規範》15.2.5 的「1.5 公尺以上為宜」。
    pub usable_refuge_min_m: f64,
    pub signal: SignalPlan,
    pub demand: Demand,
    /// 公車停靠站在停止線上游多遠；`None` 表示不設站。
    pub bus_stop_before_line_m: Option<f64>,
    pub bus_dwell_s: f64,
    /// 沒有臨停彎的那一側，每小時在最外側車道發生幾次違停／卸貨佔用。
    pub curb_blockage_per_h: f64,
    pub curb_blockage_duration_s: f64,
    /// 車輛對「即將走進車道」的行人預看多久。
    pub driver_yield_horizon_s: f64,
}

impl Default for Scenario {
    fn default() -> Self {
        Self {
            seed: 1,
            duration_s: 600.0,
            dt_s: 0.1,
            road_length_m: 200.0,
            crosswalk_width_m: 4.0,
            speed_limit_kmh: 50.0,
            traffic_side: TrafficSide::Right,
            direction_overrides: BTreeMap::new(),
            usable_refuge_min_m: 1.5,
            signal: SignalPlan::default(),
            demand: Demand::default(),
            bus_stop_before_line_m: None,
            bus_dwell_s: 20.0,
            curb_blockage_per_h: 0.0,
            curb_blockage_duration_s: 60.0,
            driver_yield_horizon_s: 1.0,
        }
    }
}

impl Scenario {
    pub fn from_json(json: &str) -> Result<Self, SimError> {
        let s: Self = serde_json::from_str(json).map_err(|e| SimError::Json(e.to_string()))?;
        s.validate()?;
        Ok(s)
    }

    pub fn validate(&self) -> Result<(), SimError> {
        check("dtS", self.dt_s, 0.02, 0.2)?;
        check("durationS", self.duration_s, 0.0, 86_400.0)?;
        check("roadLengthM", self.road_length_m, 80.0, 2000.0)?;
        check("crosswalkWidthM", self.crosswalk_width_m, 2.0, 8.0)?;
        check("speedLimitKmh", self.speed_limit_kmh, 10.0, 70.0)?;
        check("usableRefugeMinM", self.usable_refuge_min_m, 0.5, 12.0)?;
        for (name, d) in [
            ("forward", self.demand.forward),
            ("backward", self.demand.backward),
        ] {
            check(&format!("{name}.carVph"), d.car_vph, 0.0, 6000.0)?;
            check(
                &format!("{name}.motorcycleVph"),
                d.motorcycle_vph,
                0.0,
                6000.0,
            )?;
            check(&format!("{name}.busVph"), d.bus_vph, 0.0, 600.0)?;
            check(&format!("{name}.turningVph"), d.turning_vph, 0.0, 2000.0)?;
        }
        let p = self.demand.pedestrian;
        check("pedestrian.fromNearPerH", p.from_near_per_h, 0.0, 20_000.0)?;
        check("pedestrian.fromFarPerH", p.from_far_per_h, 0.0, 20_000.0)?;
        check("pedestrian.seniorShare", p.senior_share, 0.0, 1.0)?;
        check("pedestrian.violationShare", p.violation_share, 0.0, 1.0)?;
        check("busDwellS", self.bus_dwell_s, 0.0, 600.0)?;
        check("curbBlockagePerH", self.curb_blockage_per_h, 0.0, 120.0)?;
        check(
            "curbBlockageDurationS",
            self.curb_blockage_duration_s,
            1.0,
            3600.0,
        )?;
        check(
            "driverYieldHorizonS",
            self.driver_yield_horizon_s,
            0.0,
            10.0,
        )?;
        if let Some(before) = self.bus_stop_before_line_m {
            let line = self.road_length_m / 2.0
                - self.crosswalk_width_m / 2.0
                - crate::network::STOP_LINE_SETBACK_M;
            check("busStopBeforeLineM", before, 5.0, line - 15.0)?;
        }
        self.signal.validate(self.dt_s)
    }
}

pub(crate) fn check(name: &str, value: f64, lo: f64, hi: f64) -> Result<(), SimError> {
    // NaN 不在任何區間內，會一併擋掉。
    if (lo..=hi).contains(&value) {
        Ok(())
    } else {
        Err(SimError::InvalidScenario(format!(
            "{name} 須介於 {lo} 與 {hi}，目前 {value}"
        )))
    }
}
