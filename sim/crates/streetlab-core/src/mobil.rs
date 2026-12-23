//! MOBIL 換道決策。參數皆為「模型假設（未查證）」。

/// 禮讓係數。
pub const POLITENESS: f64 = 0.3;
/// 換道門檻（m/s²）。
pub const THRESHOLD: f64 = 0.2;
/// 新後車可接受的最大減速度（m/s²）。
pub const SAFE_DECEL: f64 = 3.0;
/// 兩次換道的最短間隔（s）。
pub const COOLDOWN_S: f64 = 3.0;

/// 換道前後各車的 IDM 加速度。沒有該後車時 before 與 after 都填 0。
#[derive(Debug, Clone, Copy, Default)]
pub struct Accelerations {
    pub own_before: f64,
    pub own_after: f64,
    pub old_follower_before: f64,
    pub old_follower_after: f64,
    pub new_follower_before: f64,
    pub new_follower_after: f64,
}

/// 安全且有利時回傳超出門檻的利得。
pub fn gain(a: &Accelerations) -> Option<f64> {
    if a.new_follower_after < -SAFE_DECEL || a.own_after < -SAFE_DECEL {
        return None;
    }
    let others = (a.new_follower_after - a.new_follower_before)
        + (a.old_follower_after - a.old_follower_before);
    let g = a.own_after - a.own_before + POLITENESS * others - THRESHOLD;
    (g > 0.0).then_some(g)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unsafe_change_is_rejected_even_if_attractive() {
        let a = Accelerations {
            own_after: 2.0,
            new_follower_after: -4.0,
            ..Default::default()
        };
        assert_eq!(gain(&a), None);
    }

    #[test]
    fn gain_must_exceed_threshold() {
        let small = Accelerations {
            own_after: 0.1,
            ..Default::default()
        };
        let large = Accelerations {
            own_after: 1.0,
            ..Default::default()
        };
        assert_eq!(gain(&small), None);
        assert!((gain(&large).unwrap() - 0.8).abs() < 1e-12);
    }
}
