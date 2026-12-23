import { SEGMENT_CATALOG } from "./catalog";
import type {
  CapacityBreakdown,
  ComplianceDiagnostic,
  PedestrianLos,
  StreetDesign,
  StreetMetrics,
  StreetSegment,
} from "./types";

const ADULT_WALK_SPEED_MPS = 1.2;
const SENIOR_WALK_SPEED_MPS = 0.8;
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
  if (vp <= 16) return "A";
  if (vp <= 23) return "B";
  if (vp <= 33) return "C";
  if (vp <= 49) return "D";
  if (vp <= 75) return "E";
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
    const narrowSidewalk = design.segments.find(
      (s) => s.kind === "sidewalk" && s.widthM < 1.5,
    );
    if (narrowSidewalk) {
      diagnostics.push({
        id: "narrow-sidewalk",
        severity: "warn",
        title: "實體人行道淨寬低於 1.5 m",
        detail: `偵測到 ${narrowSidewalk.widthM} m 的實體人行道，難以滿足輪椅與嬰兒車順暢通行（建議淨寬 >= 1.5 m，理想 >= 2.0 m）。`,
      });
    }
  }

  if (maxConsecutiveMotorLanes >= 4 && !hasRefugeIsland) {
    diagnostics.push({
      id: "missing-refuge-island",
      severity: "warn",
      title: "連續 4 車道以上缺乏中央庇護島",
      detail: `行人單次連續穿越距離達 ${round2(maxContinuousCrossingM)} m（高齡者約需 ${crossingTimeSeniorS} 秒），建議縮減車道寬度並增設 >= 1.8 m 中央庇護島。`,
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
      detail: `目前含有 ${wideMotorLane.widthM} m 車道；依台灣市區道路規範標準車道為 3.25 m（最小 2.80 m），縮減至 3.0–3.25 m 有助降低車速並釋出空間給行人或庇護島。`,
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
