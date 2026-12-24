import { SEGMENT_CATALOG } from "./catalog";
import { hasShadeSource, MIN_PLANTING_WIDTH_M } from "./climate";
import type {
  Diagnostic,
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
): Diagnostic[] {
  const { segments, rowWidthM } = design;
  const found: Diagnostic[] = [];

  if (metrics.usedWidthM - rowWidthM > ROUND_EPSILON) {
    found.push({
      id: "row-overflow",
      severity: "error",
      usedM: metrics.usedWidthM,
      rowM: rowWidthM,
      overM: round2(metrics.usedWidthM - rowWidthM),
    });
  }

  if (metrics.physicalSidewalkWidthM === 0) {
    found.push({ id: "no-physical-sidewalk", severity: "warn" });
  } else {
    // 《市區道路及附屬工程設計標準》第 16 條：一般 1.5 m；路寬 12 m 以下 1.2 m
    const minM = rowWidthM <= 12 ? 1.2 : 1.5;
    const narrow = segments.find((s) => s.kind === "sidewalk" && s.widthM < minM);
    if (narrow) found.push({ id: "narrow-sidewalk", severity: "warn", widthM: narrow.widthM, minM });
  }

  if (metrics.maxContinuousCrossingM >= REFUGE_ADVISED_CROSSING_M && !metrics.hasRefugeIsland) {
    const required = metrics.maxContinuousCrossingM >= REFUGE_REQUIRED_CROSSING_M;
    found.push({
      id: "missing-refuge-island",
      severity: "warn",
      thresholdM: required ? REFUGE_REQUIRED_CROSSING_M : REFUGE_ADVISED_CROSSING_M,
      crossingM: metrics.maxContinuousCrossingM,
      seniorS: metrics.crossingTimeSeniorS,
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
      widthM: narrowestRefugeM,
      belowCode,
    });
  }

  const doorZoneGaps = segments
    .map((seg, i) => (isBikeLane(seg) ? nearestParkingGapM(segments, i) : null))
    .filter((gap) => gap !== null);
  const doorZoneGapM = Math.min(...doorZoneGaps);
  if (doorZoneGapM < DOOR_ZONE_M) {
    found.push({ id: "door-zone", severity: "warn", gapM: round2(doorZoneGapM), minM: DOOR_ZONE_M });
  }

  const exposedMarked = segments.some(
    (seg, i) =>
      seg.kind === "marked-sidewalk" &&
      neighbors(segments, i).some((n) => n.kind === "motor-lane" && n.widthM >= FAST_LANE_M),
  );
  if (exposedMarked) {
    found.push({ id: "marked-sidewalk-exposed", severity: "warn", laneM: FAST_LANE_M });
  }

  const crampedSidewalk = segments.find(
    (seg, i) =>
      seg.kind === "sidewalk" &&
      seg.widthM < SIDEWALK_WITHOUT_BUFFER_M &&
      !neighbors(segments, i).some((n) => n.kind === "buffer"),
  );
  if (crampedSidewalk) {
    found.push({ id: "sidewalk-without-buffer", severity: "info", widthM: crampedSidewalk.widthM });
  }

  const narrowLane = segments.find((s) => s.widthM < (LANE_MIN_WIDTHS[s.kind] ?? 0));
  if (narrowLane) {
    found.push({
      id: "narrow-lane",
      severity: "warn",
      kind: narrowLane.kind,
      widthM: narrowLane.widthM,
      minM: LANE_MIN_WIDTHS[narrowLane.kind]!,
    });
  }

  const clearM = metrics.fireClearWidthM;
  found.push({
    id: "fire-access",
    severity: clearM < FIRE_ACCESS_M ? "warn" : "pass",
    clearM,
    minM: FIRE_ACCESS_M,
    tallM: FIRE_ACCESS_TALL_M,
  });

  const wideMotorLane = segments.find((s) => s.kind === "motor-lane" && s.widthM >= 3.5);
  if (wideMotorLane) {
    found.push({ id: "wide-motor-lane", severity: "info", widthM: wideMotorLane.widthM });
  }

  const motorLaneCount = segments.filter((s) => SEGMENT_CATALOG[s.kind].isMotorVehicleLane).length;
  if (rowWidthM >= 20 && motorLaneCount >= 3 && !segments.some((s) => s.kind === "curb-zone")) {
    found.push({ id: "missing-curb-zone", severity: "info" });
  }

  if (metrics.pedestrianWidthM > 0 && !hasShadeSource(segments)) {
    found.push({ id: "no-shade", severity: "info", minPlantingM: MIN_PLANTING_WIDTH_M });
  }

  return found;
}
