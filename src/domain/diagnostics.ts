import { SEGMENT_CATALOG } from "./catalog";
import { hasShadeSource, MIN_PLANTING_WIDTH_M } from "./climate";
import type {
  ComplianceDiagnostic,
  SegmentKind,
  StreetDesign,
  StreetMetrics,
  StreetSegment,
} from "./types";

const ROUND_EPSILON = 1e-6;

/** 《市區道路及附屬工程設計規範》15.2.5：穿越道 15 m 以上宜設、25 m 以上應設庇護島，寬 1.5 m 以上為宜 */
const REFUGE_ADVISED_CROSSING_M = 15;
const REFUGE_REQUIRED_CROSSING_M = 25;
const REFUGE_MIN_WIDTH_M = 1.5;
/** 輪椅、推車或牽腳踏車停等較寬裕的寬度（模型假設） */
const REFUGE_COMFORT_WIDTH_M = 1.8;

/** 《劃設消防車輛救災活動空間指導原則》 */
const FIRE_ACCESS_M = 3.5;
const FIRE_ACCESS_TALL_M = 4;

const DOOR_ZONE_M = 0.75;
const FAST_LANE_M = 3.25;
const SIDEWALK_WITHOUT_BUFFER_M = 2;

/** 低於這個寬度就提醒；編輯器本身會擋，只有手改網址才會出現 */
const LANE_MIN_WIDTHS: Partial<Record<SegmentKind, number>> = {
  "motor-lane": 2.8,
  "bus-lane": 3,
  "lrt-lane": 3.2,
  "scooter-lane": 1.5,
  "left-turn-lane": 2.7,
  "bus-bay": 3,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function label(segment: StreetSegment): string {
  return SEGMENT_CATALOG[segment.kind].zh;
}

function isBikeLane({ kind }: StreetSegment): boolean {
  return kind === "bike-lane-protected" || kind === "bike-lane-painted";
}

/** 自行車道往兩邊看，隔著設施帶碰到的停車帶距離多遠；取最近的，沒有停車帶回 null */
function nearestParkingGapM(segments: readonly StreetSegment[], bikeIndex: number): number | null {
  let nearest: number | null = null;
  for (const step of [-1, 1]) {
    let gap = 0;
    let i = bikeIndex + step;
    while (segments[i]?.kind === "buffer") {
      gap += segments[i]!.widthM;
      i += step;
    }
    if (segments[i]?.kind === "curb-zone") nearest = Math.min(nearest ?? gap, gap);
  }
  return nearest;
}

function neighbors(segments: readonly StreetSegment[], index: number): StreetSegment[] {
  return [segments[index - 1], segments[index + 1]].filter((seg) => seg !== undefined);
}

/** 依斷面與已算好的指標逐條檢核；每條規則的出處見 rules.ts */
export function diagnose(
  design: StreetDesign,
  metrics: Omit<StreetMetrics, "diagnostics">,
): ComplianceDiagnostic[] {
  const { segments, rowWidthM } = design;
  const found: ComplianceDiagnostic[] = [];

  if (metrics.usedWidthM - rowWidthM > ROUND_EPSILON) {
    found.push({
      id: "row-overflow",
      severity: "error",
      title: "斷面總寬度超出路權",
      detail: `目前已配置 ${metrics.usedWidthM} m，超出 ${rowWidthM} m 路權 ${round2(metrics.usedWidthM - rowWidthM)} m。`,
    });
  }

  if (metrics.physicalSidewalkWidthM === 0) {
    found.push({
      id: "no-physical-sidewalk",
      severity: "warn",
      title: "缺乏實體人行道",
      detail:
        "整條斷面沒有實體人行道（僅靠標線或騎樓容易遭違停與障礙物阻斷），建議至少留設雙側或單側實體人行道。",
    });
  } else {
    // 《市區道路及附屬工程設計標準》第 16 條：一般 1.5 m；路寬 12 m 以下 1.2 m
    const minSidewalkM = rowWidthM <= 12 ? 1.2 : 1.5;
    const narrowSidewalk = segments.find((s) => s.kind === "sidewalk" && s.widthM < minSidewalkM);
    if (narrowSidewalk) {
      found.push({
        id: "narrow-sidewalk",
        severity: "warn",
        title: `實體人行道淨寬低於 ${minSidewalkM} m`,
        detail: `偵測到 ${narrowSidewalk.widthM} m 的實體人行道，低於《市區道路及附屬工程設計標準》第 16 條的最小淨寬 ${minSidewalkM} m（設計規範 6.1 以 2.5 m 以上為宜）。`,
      });
    }
  }

  if (metrics.maxContinuousCrossingM >= REFUGE_ADVISED_CROSSING_M && !metrics.hasRefugeIsland) {
    const required = metrics.maxContinuousCrossingM >= REFUGE_REQUIRED_CROSSING_M;
    found.push({
      id: "missing-refuge-island",
      severity: "warn",
      title: `穿越距離 ${required ? REFUGE_REQUIRED_CROSSING_M : REFUGE_ADVISED_CROSSING_M} m 以上但沒有庇護島`,
      detail: `行人單次連續穿越距離達 ${metrics.maxContinuousCrossingM} m（高齡者約需 ${metrics.crossingTimeSeniorS} 秒）。設計規範 15.2.5：行人穿越道 15 m 以上宜設、25 m 以上應設庇護島，寬度以 1.5 m 以上為宜。`,
    });
  }

  const narrowestRefugeM = Math.min(
    ...segments.filter((s) => s.kind === "refuge-island").map((s) => s.widthM),
  );
  if (narrowestRefugeM < REFUGE_COMFORT_WIDTH_M) {
    const belowCode = narrowestRefugeM < REFUGE_MIN_WIDTH_M;
    found.push({
      id: "narrow-refuge-island",
      severity: belowCode ? "warn" : "info",
      title: belowCode ? "庇護島寬度不到 1.5 m" : "庇護島可再加寬到 1.8 m 以上",
      detail: `目前庇護島寬 ${narrowestRefugeM} m。設計規範 15.2.5 以 1.5 m 以上為宜；輪椅、嬰兒車或牽腳踏車停等，1.8 m 以上較寬裕（1.8 m 為模型假設，不是規範值）。`,
    });
  }

  const doorZoneGaps = segments
    .map((seg, i) => (isBikeLane(seg) ? nearestParkingGapM(segments, i) : null))
    .filter((gap) => gap !== null);
  const doorZoneGapM = Math.min(...doorZoneGaps);
  if (doorZoneGapM < DOOR_ZONE_M) {
    found.push({
      id: "door-zone",
      severity: "warn",
      title: "自行車道位於路邊停車的開門區",
      detail: `自行車道與停車／臨停帶之間${doorZoneGapM === 0 ? "沒有緩衝" : `只有 ${round2(doorZoneGapM)} m 緩衝`}，車門打開可能撞到騎士。建議順序改為「人行道 → 自行車道 → 緩衝帶 → 停車帶 → 車道」，緩衝至少 ${DOOR_ZONE_M} m。`,
    });
  }

  const exposedMarked = segments.some(
    (seg, i) =>
      seg.kind === "marked-sidewalk" &&
      neighbors(segments, i).some((n) => n.kind === "motor-lane" && n.widthM >= FAST_LANE_M),
  );
  if (exposedMarked) {
    found.push({
      id: "marked-sidewalk-exposed",
      severity: "warn",
      title: "標線型人行道緊鄰寬車道",
      detail: `標線型人行道旁邊就是 ${FAST_LANE_M} m 以上的車道，中間沒有任何隔離。寬車道的車速通常較快，建議改成實體人行道，或加設緩衝帶、防撞桿。`,
    });
  }

  const crampedSidewalk = segments.find(
    (seg, i) =>
      seg.kind === "sidewalk" &&
      seg.widthM < SIDEWALK_WITHOUT_BUFFER_M &&
      !neighbors(segments, i).some((n) => n.kind === "buffer"),
  );
  if (crampedSidewalk) {
    found.push({
      id: "sidewalk-without-buffer",
      severity: "info",
      title: "窄人行道旁沒有設施帶",
      detail: `${crampedSidewalk.widthM} m 的實體人行道旁沒有獨立設施帶，變電箱、路燈或樹穴若設在人行道上，剩餘淨寬可能不足。設計標準第 16 條要求的是扣除設施後的淨寬。`,
    });
  }

  const narrowLane = segments.find((s) => s.widthM < (LANE_MIN_WIDTHS[s.kind] ?? 0));
  if (narrowLane) {
    found.push({
      id: "narrow-lane",
      severity: "warn",
      title: `${label(narrowLane)}寬度不足`,
      detail: `目前 ${narrowLane.widthM} m，低於這類車道的下限 ${LANE_MIN_WIDTHS[narrowLane.kind]} m。`,
    });
  }

  const fire = metrics.fireClearWidthM;
  if (fire < FIRE_ACCESS_M) {
    found.push({
      id: "fire-access",
      severity: "warn",
      title: `連續行車淨寬不到 ${FIRE_ACCESS_M} m，消防車可能難以通行`,
      detail: `斷面上最寬的一段連續行車路幅只有 ${fire} m（停車帶、停靠彎、庇護島與實體自行車道都不計入）。`,
    });
  } else {
    found.push({
      id: "fire-access",
      severity: "pass",
      title: `行車淨寬符合消防車通行需求（${fire} m）`,
      detail:
        fire >= FIRE_ACCESS_TALL_M
          ? `最寬的一段連續行車路幅達 ${FIRE_ACCESS_TALL_M} m 以上。這裡只檢查斷面寬度，淨高、轉彎半徑與救災活動空間要另外確認。`
          : `達到 ${FIRE_ACCESS_M} m，但不到 ${FIRE_ACCESS_TALL_M} m；沿街有六層以上建築物時需要 ${FIRE_ACCESS_TALL_M} m。`,
    });
  }

  const wideMotorLane = segments.find((s) => s.kind === "motor-lane" && s.widthM >= 3.5);
  if (wideMotorLane) {
    found.push({
      id: "wide-motor-lane",
      severity: "info",
      title: "市區車道寬度 >= 3.5 m（可評估車道瘦身）",
      detail: `目前含有 ${wideMotorLane.widthM} m 車道；《市區道路及附屬工程設計標準》第 11 條的最小寬度為主要／次要道路 3.0 m、服務道路 2.8 m，可評估縮減至 3.0–3.25 m，把空間留給行人或庇護島（3.5 m 門檻為模型假設）。`,
    });
  }

  const motorLaneCount = segments.filter((s) => SEGMENT_CATALOG[s.kind].isMotorVehicleLane).length;
  if (rowWidthM >= 20 && motorLaneCount >= 3 && !segments.some((s) => s.kind === "curb-zone")) {
    found.push({
      id: "missing-curb-zone",
      severity: "info",
      title: "幹道缺少路側臨停／卸貨空間",
      detail:
        "台灣商業或住宅幹道若未明確劃設避車彎或臨停卸貨區，最外側車道實務上容易被外送與貨車違停佔用。",
    });
  }

  if (metrics.pedestrianWidthM > 0 && !hasShadeSource(segments)) {
    found.push({
      id: "no-shade",
      severity: "info",
      title: "人行空間缺乏遮蔭",
      detail: `整條斷面沒有騎樓，也沒有 ${MIN_PLANTING_WIDTH_M} m 以上可種行道樹的設施帶或庇護島。夏季日照下步行舒適度可能偏低。這是舒適度提醒，不是法規或安全檢核。`,
    });
  }

  return found;
}
