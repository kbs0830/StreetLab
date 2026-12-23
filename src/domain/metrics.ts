import { SEGMENT_CATALOG } from "./catalog";
import type {
  CapacityBreakdown,
  ComplianceDiagnostic,
  PedestrianLos,
  StreetDesign,
  StreetMetrics,
  StreetSegment,
} from "./types";

/** 《道路交通標誌標線號誌設置規則》第 231 條：行人閃光時間一般使用 1 公尺/秒 */
export const ADULT_WALK_SPEED_MPS = 1.0;
/** 同條「學童眾多地點」的值；條文沒有高齡者規定，用於高齡者屬模型假設 */
export const SENIOR_WALK_SPEED_MPS = 0.8;
/** 《市區道路及附屬工程設計規範》15.2.5：穿越道 15 m 以上宜設、25 m 以上應設庇護島 */
const REFUGE_ADVISED_CROSSING_M = 15;
const REFUGE_REQUIRED_CROSSING_M = 25;
const DEFAULT_PEAK_PED_FLOW_PPH = 600;
const ROUND_EPSILON = 1e-6;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function isRoadway(segment: StreetSegment): boolean {
  return !SEGMENT_CATALOG[segment.kind].isPedestrianSpace;
}

function classifyPedestrianLos(
  effectivePedWidthM: number,
  physicalSidewalkWidthM: number,
  peakPedFlowPph: number,
): PedestrianLos {
  // docs/MODEL.md §3：實體人行道不足 0.9 m 一律 F（標線與騎樓不算實體）
  if (physicalSidewalkWidthM < 0.9) return "F";
  // 每分鐘每公尺行人流率 vp = (雙向尖峰人/小時) / 60 / 有效淨寬
  const vp = peakPedFlowPph / 60 / effectivePedWidthM;
  // 《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）
  if (vp <= 22) return "A";
  if (vp <= 29) return "B";
  if (vp <= 48) return "C";
  if (vp <= 59) return "D";
  if (vp <= 72) return "E";
  return "F";
}

/**
 * 評估單一街道斷面的運輸學指標與人本安全診斷。
 * 所有公式與模型假設見 docs/MODEL.md。
 */
export function evaluateStreet(
  design: StreetDesign,
  options?: { peakPedFlowPph?: number },
): StreetMetrics {
  const peakPedFlowPph = options?.peakPedFlowPph ?? DEFAULT_PEAK_PED_FLOW_PPH;

  let usedWidthM = 0;
  let pedestrianWidthM = 0;
  let physicalSidewalkWidthM = 0;
  let motorWidthM = 0;
  let hasRefugeIsland = false;
  let hasCurbZone = false;
  let totalMotorLanes = 0;

  let currentMotorStreak = 0;
  let maxConsecutiveMotorLanes = 0;

  let currentCrossingM = 0;
  let maxContinuousCrossingM = 0;

  const capacity: CapacityBreakdown = {
    pedestrian: 0,
    bike: 0,
    transit: 0,
    motor: 0,
    total: 0,
  };

  // 斷面最左／最右緣連續的行人空間（含標線型人行道）是起訖點，不算進穿越距離
  const firstRoadway = design.segments.findIndex(isRoadway);
  const lastRoadway = design.segments.findLastIndex(isRoadway);

  for (const [index, segment] of design.segments.entries()) {
    const spec = SEGMENT_CATALOG[segment.kind];
    usedWidthM += segment.widthM;

    if (spec.isPedestrianSpace) {
      pedestrianWidthM += segment.widthM;
      if (spec.isPhysicalSidewalk) {
        physicalSidewalkWidthM += segment.widthM;
      }
      capacity.pedestrian += Math.round(spec.basePphpd * (segment.widthM / 2.0));
    } else if (spec.group === "bike") {
      capacity.bike += spec.basePphpd;
    } else if (spec.group === "transit") {
      capacity.transit += spec.basePphpd;
    } else if (spec.group === "motor") {
      capacity.motor += spec.basePphpd;
    }

    if (segment.kind === "refuge-island") {
      hasRefugeIsland = true;
    }
    if (segment.kind === "curb-zone") {
      hasCurbZone = true;
    }

    if (spec.isMotorVehicleLane) {
      motorWidthM += segment.widthM;
      totalMotorLanes += 1;
      currentMotorStreak += 1;
      if (currentMotorStreak > maxConsecutiveMotorLanes) {
        maxConsecutiveMotorLanes = currentMotorStreak;
      }
    } else {
      currentMotorStreak = 0;
    }

    // 行人一次需跨越的連續非行人／非庇護島寬度
    const isSafePauseZone =
      index < firstRoadway ||
      index > lastRoadway ||
      spec.isPhysicalSidewalk ||
      segment.kind === "refuge-island" ||
      segment.kind === "arcade";
    if (isSafePauseZone) {
      currentCrossingM = 0;
    } else {
      currentCrossingM += segment.widthM;
      if (currentCrossingM > maxContinuousCrossingM) {
        maxContinuousCrossingM = currentCrossingM;
      }
    }
  }

  capacity.total =
    capacity.pedestrian + capacity.bike + capacity.transit + capacity.motor;

  const remainingWidthM = round2(design.rowWidthM - usedWidthM);
  const crossingTimeAdultS = round2(maxContinuousCrossingM / ADULT_WALK_SPEED_MPS);
  const crossingTimeSeniorS = round2(maxContinuousCrossingM / SENIOR_WALK_SPEED_MPS);
  const pedestrianLos = classifyPedestrianLos(
    pedestrianWidthM,
    physicalSidewalkWidthM,
    peakPedFlowPph,
  );

  const diagnostics: ComplianceDiagnostic[] = [];

  if (usedWidthM - design.rowWidthM > ROUND_EPSILON) {
    diagnostics.push({
      id: "row-overflow",
      severity: "error",
      title: "斷面總寬度超出路權",
      detail: `目前已配置 ${round2(usedWidthM)} m，超出 ${design.rowWidthM} m 路權 ${round2(usedWidthM - design.rowWidthM)} m。`,
    });
  }

  if (physicalSidewalkWidthM === 0) {
    diagnostics.push({
      id: "no-physical-sidewalk",
      severity: "warn",
      title: "缺乏實體人行道",
      detail: "整條斷面沒有實體人行道（僅靠標線或騎樓容易遭違停與障礙物阻斷），建議至少留設雙側或單側實體人行道。",
    });
  } else {
    // 《市區道路及附屬工程設計標準》第 16 條：一般 1.5 m；路寬 12 m 以下 1.2 m
    const minSidewalkM = design.rowWidthM <= 12 ? 1.2 : 1.5;
    const narrowSidewalk = design.segments.find(
      (s) => s.kind === "sidewalk" && s.widthM < minSidewalkM,
    );
    if (narrowSidewalk) {
      diagnostics.push({
        id: "narrow-sidewalk",
        severity: "warn",
        title: `實體人行道淨寬低於 ${minSidewalkM} m`,
        detail: `偵測到 ${narrowSidewalk.widthM} m 的實體人行道，低於《市區道路及附屬工程設計標準》第 16 條的最小淨寬 ${minSidewalkM} m（設計規範 6.1 以 2.5 m 以上為宜）。`,
      });
    }
  }

  if (maxContinuousCrossingM >= REFUGE_ADVISED_CROSSING_M && !hasRefugeIsland) {
    const required = maxContinuousCrossingM >= REFUGE_REQUIRED_CROSSING_M;
    diagnostics.push({
      id: "missing-refuge-island",
      severity: "warn",
      title: `穿越距離 ${required ? REFUGE_REQUIRED_CROSSING_M : REFUGE_ADVISED_CROSSING_M} m 以上但沒有庇護島`,
      detail: `行人單次連續穿越距離達 ${round2(maxContinuousCrossingM)} m（高齡者約需 ${crossingTimeSeniorS} 秒）。設計規範 15.2.5：行人穿越道 15 m 以上宜設、25 m 以上應設庇護島，寬度以 1.5 m 以上為宜。`,
    });
  }

  const wideMotorLane = design.segments.find(
    (s) => s.kind === "motor-lane" && s.widthM >= 3.5,
  );
  if (wideMotorLane) {
    diagnostics.push({
      id: "wide-motor-lane",
      severity: "info",
      title: "市區車道寬度 >= 3.5 m（可評估車道瘦身）",
      detail: `目前含有 ${wideMotorLane.widthM} m 車道；《市區道路及附屬工程設計標準》第 11 條的最小寬度為主要／次要道路 3.0 m、服務道路 2.8 m，可評估縮減至 3.0–3.25 m，把空間留給行人或庇護島（3.5 m 門檻為模型假設）。`,
    });
  }

  if (design.rowWidthM >= 20 && totalMotorLanes >= 3 && !hasCurbZone) {
    diagnostics.push({
      id: "missing-curb-zone",
      severity: "info",
      title: "幹道缺少路側臨停／卸貨空間",
      detail: "台灣商業或住宅幹道若未明確劃設避車彎或臨停卸貨區，最外側車道實務上容易被外送與貨車違停佔用。",
    });
  }

  return {
    rowWidthM: design.rowWidthM,
    usedWidthM: round2(usedWidthM),
    remainingWidthM,
    pedestrianWidthM: round2(pedestrianWidthM),
    physicalSidewalkWidthM: round2(physicalSidewalkWidthM),
    motorWidthM: round2(motorWidthM),
    maxConsecutiveMotorLanes,
    maxContinuousCrossingM: round2(maxContinuousCrossingM),
    crossingTimeAdultS,
    crossingTimeSeniorS,
    hasRefugeIsland,
    pedestrianLos,
    capacityPphpd: capacity,
    diagnostics,
  };
}
