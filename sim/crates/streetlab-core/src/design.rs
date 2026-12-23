//! 街道斷面輸入。欄位與限制對齊 `src/domain/types.ts` 的 `streetDesignSchema`。

use serde::{Deserialize, Serialize};

use crate::SimError;

/// 街道元件種類（與 TypeScript 的 `SEGMENT_KINDS` 一致）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SegmentKind {
    Sidewalk,
    MarkedSidewalk,
    Arcade,
    Buffer,
    RefugeIsland,
    BikeLaneProtected,
    BikeLanePainted,
    BusLane,
    LrtLane,
    MotorLane,
    CurbZone,
}

impl SegmentKind {
    /// 是否屬於車行範圍（行人穿越時要走過、且不能停等）。
    pub fn is_roadway(self) -> bool {
        matches!(
            self,
            Self::BikeLaneProtected
                | Self::BikeLanePainted
                | Self::BusLane
                | Self::LrtLane
                | Self::MotorLane
                | Self::CurbZone
        )
    }

    /// 本模型會產生車流的車道。
    pub fn is_simulated_lane(self) -> bool {
        matches!(self, Self::BusLane | Self::MotorLane)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Segment {
    pub id: String,
    pub kind: SegmentKind,
    pub width_m: f64,
}

/// 街道斷面。`segments` 由斷面左側（y = 0）往右排列。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StreetDesign {
    pub name: String,
    pub row_width_m: f64,
    pub segments: Vec<Segment>,
}

impl StreetDesign {
    /// 解析 JSON 並驗證。
    pub fn from_json(json: &str) -> Result<Self, SimError> {
        let design: Self = serde_json::from_str(json).map_err(|e| SimError::Json(e.to_string()))?;
        design.validate()?;
        Ok(design)
    }

    /// 與 zod schema 相同的限制。路權寬度溢出在 TypeScript 端只是診斷，這裡不擋。
    pub fn validate(&self) -> Result<(), SimError> {
        let fail = |m: String| Err(SimError::InvalidDesign(m));
        // zod 的字串長度以 UTF-16 code unit 計。
        let name_len = self.name.encode_utf16().count();
        if !(1..=80).contains(&name_len) {
            return fail(format!("name 長度須為 1–80，目前 {name_len}"));
        }
        if !(8.0..=40.0).contains(&self.row_width_m) {
            return fail(format!("rowWidthM 須為 8–40，目前 {}", self.row_width_m));
        }
        if !(1..=24).contains(&self.segments.len()) {
            return fail(format!(
                "segments 須為 1–24 個，目前 {}",
                self.segments.len()
            ));
        }
        for (i, seg) in self.segments.iter().enumerate() {
            if seg.id.is_empty() {
                return fail(format!("第 {i} 個元件的 id 是空字串"));
            }
            if !(0.5..=12.0).contains(&seg.width_m) {
                return fail(format!(
                    "元件 {} 的 widthM 須為 0.5–12，目前 {}",
                    seg.id, seg.width_m
                ));
            }
        }
        Ok(())
    }
}
