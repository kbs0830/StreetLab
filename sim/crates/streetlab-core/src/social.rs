//! 簡化版 Social Force：朝目標的驅動力 ＋ 行人間指數排斥 ＋ 行穿線邊界。
//! 參數皆為「模型假設（未查證）」。

/// 反應時間（s）。
pub const TAU_S: f64 = 0.5;
/// 排斥強度（m/s²）。
pub const REPULSION: f64 = 2.0;
/// 排斥衰減距離（m）。
pub const RANGE_M: f64 = 0.3;
/// 行人半徑（m）。
pub const RADIUS_M: f64 = 0.25;
/// 對背後行人的感受權重。
pub const ANISOTROPY: f64 = 0.3;
/// 遠於此距離忽略排斥。
pub const CUTOFF_M: f64 = 3.0;
/// 速度上限為期望速度的倍數。
pub const SPEED_CAP: f64 = 1.3;

/// 另一位行人對本行人的排斥加速度。`heading` 為本行人的期望 y 方向（±1）。
/// 正面相遇時各自偏向自己的右手邊，避免對稱卡死。
pub fn repulsion(pos: [f64; 2], heading: f64, other: [f64; 2]) -> [f64; 2] {
    let dx = pos[0] - other[0];
    let dy = pos[1] - other[1];
    let d2 = dx * dx + dy * dy;
    if d2 > CUTOFF_M * CUTOFF_M {
        return [0.0, 0.0];
    }
    let d = d2.sqrt().max(0.05);
    // 完全重疊時沒有方向，用期望方向的右側分開。
    let (nx, ny) = if d2 < 1e-12 {
        (heading, 0.0)
    } else {
        (dx / d, dy / d)
    };
    let ahead = -ny * heading; // 對方在前方時為 +1
    let weight = ANISOTROPY + (1.0 - ANISOTROPY) * (1.0 + ahead) / 2.0;
    let f = REPULSION * libm::exp((2.0 * RADIUS_M - d) / RANGE_M) * weight;
    let side = if ahead > 0.7 { 0.5 * f * heading } else { 0.0 };
    [f * nx + side, f * ny]
}

/// 行穿線左右邊界（x = ±half）的推力。
pub fn wall(x: f64, half: f64) -> f64 {
    let push = |dist: f64| REPULSION * libm::exp((RADIUS_M - dist) / 0.1);
    push(x + half) - push(half - x)
}
