//! 衝突指標。
//!
//! - **衝突區**：行穿線範圍 × 車道中心左右各 [`CONFLICT_HALF_M`]。
//! - **PET**：先到者完全離開衝突區，到後到者進入的時間差；兩者同時在區內記 0。
//!   每次「進入」只與另一方最近一次離開配對。時間解析度為一個模擬步。
//! - **TTC**：假設雙方維持目前速度，若兩者占用衝突區的時間重疊，取重疊起點。
//!
//! 危險門檻不在此決定，由呼叫端傳入。

use std::collections::BTreeSet;

/// 衝突區橫向半寬（以小客車車身半寬計）。模型假設（未查證）。
/// 被車身擋住而停步的行人一定在此範圍之外，不會被誤記成同時占用。
pub const CONFLICT_HALF_M: f64 = 0.9;

/// 超過此值的 PET 不記錄（s）。
pub const PET_RECORD_MAX_S: f64 = 10.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Party {
    Vehicle,
    Pedestrian,
}

/// 單一衝突區的 PET 追蹤器。
#[derive(Debug, Clone, Default)]
pub struct ZoneTracker {
    present: [BTreeSet<u64>; 2],
    last_exit: [Option<f64>; 2],
}

impl ZoneTracker {
    /// 回傳本次進入產生的 PET（若有）。
    pub fn enter(&mut self, party: Party, id: u64, t: f64) -> Option<f64> {
        let me = party as usize;
        let other = 1 - me;
        if !self.present[me].insert(id) {
            return None;
        }
        if !self.present[other].is_empty() {
            return Some(0.0);
        }
        self.last_exit[other]
            .map(|te| t - te)
            .filter(|pet| *pet <= PET_RECORD_MAX_S)
    }

    pub fn exit(&mut self, party: Party, id: u64, t: f64) {
        if self.present[party as usize].remove(&id) {
            self.last_exit[party as usize] = Some(t);
        }
    }

    pub fn contains(&self, party: Party, id: u64) -> bool {
        self.present[party as usize].contains(&id)
    }
}

/// 朝衝突區移動的一方。
#[derive(Debug, Clone, Copy)]
pub struct Approach {
    /// 到衝突區入口的距離；已進入時為負。
    pub distance_m: f64,
    pub speed: f64,
    /// 自身長度（行人用直徑）。
    pub length_m: f64,
    /// 沿自身行進方向的衝突區長度。
    pub zone_m: f64,
}

impl Approach {
    fn window(self) -> Option<(f64, f64)> {
        let out = self.distance_m + self.zone_m + self.length_m;
        if out <= 0.0 || self.speed < 0.05 {
            return None;
        }
        Some(((self.distance_m / self.speed).max(0.0), out / self.speed))
    }
}

/// 等速假設下的 TTC；不會碰撞回傳 `None`。
pub fn ttc(a: Approach, b: Approach) -> Option<f64> {
    let (a_in, a_out) = a.window()?;
    let (b_in, b_out) = b.window()?;
    let start = a_in.max(b_in);
    (start < a_out.min(b_out)).then_some(start)
}
