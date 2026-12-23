use std::fmt;

/// 模擬核心的錯誤。訊息為給使用者看的中文。
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SimError {
    /// JSON 無法解析。
    Json(String),
    /// 斷面不符合 `src/domain/types.ts` 的限制。
    InvalidDesign(String),
    /// 情境參數超出允許範圍。
    InvalidScenario(String),
    /// 斷面合法，但無法建成可模擬的路網。
    Unsimulatable(String),
}

impl fmt::Display for SimError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Json(m) => write!(f, "JSON 解析失敗：{m}"),
            Self::InvalidDesign(m) => write!(f, "街道斷面不合法：{m}"),
            Self::InvalidScenario(m) => write!(f, "情境參數不合法：{m}"),
            Self::Unsimulatable(m) => write!(f, "無法模擬：{m}"),
        }
    }
}

impl std::error::Error for SimError {}
