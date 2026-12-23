//! IDM（Intelligent Driver Model）跟車與一步積分。
//!
//! `a = a_max [1 − (v/v0)⁴ − (s*/s)²]`，`s* = s0 + max(0, vT + vΔv / (2√(a_max·b)))`。
//! 所有車種參數皆為「模型假設（未查證）」。

use serde::Serialize;

/// 物理減速上限（IDM 本身無上限）。模型假設（未查證）。
pub const MAX_DECEL: f64 = 9.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub enum VehicleKind {
    Car,
    Motorcycle,
    Bus,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct IdmParams {
    /// 車種自身的期望速度上限（m/s），實際值再與速限取小。
    pub max_speed: f64,
    pub time_headway_s: f64,
    pub max_accel: f64,
    pub comfort_decel: f64,
    pub min_gap_m: f64,
    pub length_m: f64,
    pub width_m: f64,
}

impl VehicleKind {
    pub fn params(self) -> IdmParams {
        match self {
            Self::Car => IdmParams {
                max_speed: 19.4,
                time_headway_s: 1.5,
                max_accel: 1.5,
                comfort_decel: 2.0,
                min_gap_m: 2.0,
                length_m: 4.5,
                width_m: 1.8,
            },
            Self::Motorcycle => IdmParams {
                max_speed: 16.7,
                time_headway_s: 1.0,
                max_accel: 2.0,
                comfort_decel: 2.5,
                min_gap_m: 1.0,
                length_m: 2.0,
                width_m: 0.8,
            },
            Self::Bus => IdmParams {
                max_speed: 11.1,
                time_headway_s: 1.8,
                max_accel: 0.9,
                comfort_decel: 1.5,
                min_gap_m: 2.5,
                length_m: 12.0,
                width_m: 2.5,
            },
        }
    }
}

/// IDM 加速度。`leader` 為（淨間距, 前車速度）。
pub fn acceleration(p: &IdmParams, v0: f64, v: f64, leader: Option<(f64, f64)>) -> f64 {
    let r = v / v0;
    let r2 = r * r;
    let free = 1.0 - r2 * r2;
    let interaction = leader.map_or(0.0, |(gap, v_lead)| {
        let dynamic = v * p.time_headway_s
            + v * (v - v_lead) / (2.0 * (p.max_accel * p.comfort_decel).sqrt());
        let s_star = p.min_gap_m + dynamic.max(0.0);
        let q = s_star / gap.max(0.01);
        q * q
    });
    (p.max_accel * (free - interaction)).max(-MAX_DECEL)
}

/// 前車與本車同速 `v` 時的解析平衡間距 `(s0 + vT) / √(1 − (v/v0)⁴)`。
pub fn equilibrium_gap(p: &IdmParams, v0: f64, v: f64) -> f64 {
    let r = v / v0;
    let r2 = r * r;
    (p.min_gap_m + v * p.time_headway_s) / (1.0 - r2 * r2).sqrt()
}

/// 以固定加速度前進一步，速度不為負。回傳（位移, 新速度）。
pub fn advance(v: f64, a: f64, dt: f64) -> (f64, f64) {
    let next = v + a * dt;
    if next >= 0.0 {
        ((v + next) / 2.0 * dt, next)
    } else {
        // 步中停止。
        (v * v / (2.0 * -a), 0.0)
    }
}
