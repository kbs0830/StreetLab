//! 定時號誌。時相依序為：車輛綠燈 → 黃燈 → 全紅 → 行人綠燈 → 行人閃光（清道）→ 全紅。
//!
//! 秒數一律換算成整數步數，避免浮點累積誤差。

use serde::{Deserialize, Serialize};

use crate::SimError;
use crate::scenario::check;

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct SignalPlan {
    pub vehicle_green_s: f64,
    pub yellow_s: f64,
    /// 車輛紅燈後、行人綠燈前的全紅。
    pub all_red_before_walk_s: f64,
    pub walk_s: f64,
    pub ped_clearance_s: f64,
    /// 行人清道後、車輛綠燈前的全紅。
    pub all_red_after_walk_s: f64,
    /// 行人早開：行人綠燈亮起後，轉彎車延後幾秒放行。
    pub lpi_s: f64,
    /// 時相起點偏移。
    pub offset_s: f64,
}

impl Default for SignalPlan {
    fn default() -> Self {
        Self {
            vehicle_green_s: 40.0,
            yellow_s: 3.0,
            all_red_before_walk_s: 2.0,
            walk_s: 15.0,
            ped_clearance_s: 12.0,
            all_red_after_walk_s: 2.0,
            lpi_s: 0.0,
            offset_s: 0.0,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum Phase {
    VehicleGreen,
    VehicleYellow,
    AllRedBeforeWalk,
    Walk,
    PedClearance,
    AllRedAfterWalk,
}

/// 某一步的號誌狀態。
#[derive(Debug, Clone, Copy)]
pub(crate) struct SignalState {
    pub phase: Phase,
    /// 本時相已經過的步數。
    pub elapsed: u64,
    /// 本時相剩餘步數（含本步）。
    pub remaining: u64,
}

#[derive(Debug, Clone, Copy)]
pub(crate) struct SignalController {
    lengths: [u64; 6],
    cycle: u64,
    offset: u64,
    pub lpi_steps: u64,
}

const PHASES: [Phase; 6] = [
    Phase::VehicleGreen,
    Phase::VehicleYellow,
    Phase::AllRedBeforeWalk,
    Phase::Walk,
    Phase::PedClearance,
    Phase::AllRedAfterWalk,
];

/// 非負秒數 → 步數（四捨五入）。
pub(crate) fn steps(seconds: f64, dt: f64) -> u64 {
    (seconds / dt + 0.5) as u64
}

impl SignalPlan {
    pub fn validate(&self, dt: f64) -> Result<(), SimError> {
        check("signal.vehicleGreenS", self.vehicle_green_s, 5.0, 600.0)?;
        check("signal.yellowS", self.yellow_s, 2.0, 8.0)?;
        check(
            "signal.allRedBeforeWalkS",
            self.all_red_before_walk_s,
            0.0,
            30.0,
        )?;
        check("signal.walkS", self.walk_s, 3.0, 300.0)?;
        check("signal.pedClearanceS", self.ped_clearance_s, 0.0, 120.0)?;
        check(
            "signal.allRedAfterWalkS",
            self.all_red_after_walk_s,
            0.0,
            30.0,
        )?;
        check("signal.lpiS", self.lpi_s, 0.0, self.walk_s)?;
        check("signal.offsetS", self.offset_s, 0.0, 3600.0)?;
        if steps(self.walk_s, dt) == 0 {
            return Err(SimError::InvalidScenario("signal.walkS 短於一步".into()));
        }
        Ok(())
    }

    /// 週期秒數。
    pub fn cycle_s(&self) -> f64 {
        self.vehicle_green_s
            + self.yellow_s
            + self.all_red_before_walk_s
            + self.walk_s
            + self.ped_clearance_s
            + self.all_red_after_walk_s
    }
}

impl SignalController {
    pub fn new(plan: &SignalPlan, dt: f64) -> Self {
        let lengths = [
            plan.vehicle_green_s,
            plan.yellow_s,
            plan.all_red_before_walk_s,
            plan.walk_s,
            plan.ped_clearance_s,
            plan.all_red_after_walk_s,
        ]
        .map(|s| steps(s, dt));
        Self {
            lengths,
            cycle: lengths.iter().sum(),
            offset: steps(plan.offset_s, dt),
            lpi_steps: steps(plan.lpi_s, dt),
        }
    }

    pub fn state(&self, step: u64) -> SignalState {
        let mut t = (step + self.offset) % self.cycle;
        for (phase, len) in PHASES.into_iter().zip(self.lengths) {
            if t < len {
                return SignalState {
                    phase,
                    elapsed: t,
                    remaining: len - t,
                };
            }
            t -= len;
        }
        unreachable!("t < cycle 一定落在某個時相")
    }

    /// 轉彎車是否可以起步：行人綠燈經過 LPI 之後，直到清道結束。
    pub fn turn_released(&self, s: SignalState) -> bool {
        match s.phase {
            Phase::Walk => s.elapsed >= self.lpi_steps,
            Phase::PedClearance => true,
            _ => false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn phase_boundaries_are_exact() {
        let plan = SignalPlan {
            lpi_s: 4.0,
            ..SignalPlan::default()
        };
        let c = SignalController::new(&plan, 0.1);
        assert_eq!(c.state(0).phase, Phase::VehicleGreen);
        assert_eq!(c.state(399).phase, Phase::VehicleGreen);
        assert_eq!(c.state(400).phase, Phase::VehicleYellow);
        assert_eq!(c.state(430).phase, Phase::AllRedBeforeWalk);
        assert_eq!(c.state(450).phase, Phase::Walk);
        assert!(!c.turn_released(c.state(450)));
        assert!(!c.turn_released(c.state(489)));
        assert!(c.turn_released(c.state(490)));
        assert_eq!(c.state(600).phase, Phase::PedClearance);
        assert_eq!(c.state(720).phase, Phase::AllRedAfterWalk);
        assert_eq!(c.state(740).phase, Phase::VehicleGreen);
    }
}
