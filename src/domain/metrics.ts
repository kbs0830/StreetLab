import { SEGMENT_CATALOG } from "./catalog";
import { diagnose } from "./diagnostics";
import { resolveDirections } from "./direction";
import { DEFAULT_MODEL_PARAMS, type ModelParams } from "./model-params";
import type {
  CapacityBreakdown,
  PedestrianLos,
  SegmentKind,
  SidewalkSide,
  StreetDesign,
  StreetMetrics,
  StreetSegment,
} from "./types";

/** 《道路交通標誌標線號誌設置規則》第 231 條：行人閃光時間一般使用 1 公尺/秒 */
export const ADULT_WALK_SPEED_MPS = 1.0;
/** 同條「學童眾多地點」的值；條文沒有高齡者規定，用於高齡者屬模型假設 */
export const SENIOR_WALK_SPEED_MPS = 0.8;
/** 實體人行道不到這個寬度，該側一律判 F（docs/MODEL.md §3） */
const MIN_USABLE_SIDEWALK_M = 0.9;

const LOS_ORDER: readonly PedestrianLos[] = ["A", "B", "C", "D", "E", "F"];

/** 車輛（含消防車）開得過去、沒有實體阻隔的元件；停車與停靠彎可能停了車，不算 */
const DRIVABLE_KINDS: ReadonlySet<SegmentKind> = new Set([
  "motor-lane",
  "bus-lane",
  "scooter-lane",
  "left-turn-lane",
  "bike-lane-painted",
]);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sumWidth(segments: readonly StreetSegment[]): number {
  return segments.reduce((sum, seg) => sum + seg.widthM, 0);
}

function isRoadway(segment: StreetSegment): boolean {
  return !SEGMENT_CATALOG[segment.kind].isPedestrianSpace;
}

/** 車行空間：不是給人走的，也不是設施帶或庇護島 */
function isVehicleSpace({ kind }: StreetSegment): boolean {
  return (
    !SEGMENT_CATALOG[kind].isPedestrianSpace && kind !== "buffer" && kind !== "refuge-island"
  );
}

function classifyFlow(vp: number): PedestrianLos {
  // 《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）
  if (vp <= 22) return "A";
  if (vp <= 29) return "B";
  if (vp <= 48) return "C";
  if (vp <= 59) return "D";
  if (vp <= 72) return "E";
  return "F";
}

function evaluateSide(
  segments: readonly StreetSegment[],
  flowPph: number,
  params: ModelParams,
): SidewalkSide {
  const walkable = segments.filter((seg) => SEGMENT_CATALOG[seg.kind].isPedestrianSpace);
  const widthM = sumWidth(walkable);
  const physicalWidthM = sumWidth(
    walkable.filter((seg) => SEGMENT_CATALOG[seg.kind].isPhysicalSidewalk),
  );
  const effectiveWidthM = Math.max(0, widthM - params.shyDistanceM * 2);
  // 每分鐘每公尺行人流率 vp = 尖峰 15 分鐘流率 / 60 / 有效淨寬
  const vp = flowPph / params.peakHourFactor / 60 / effectiveWidthM;
  const usable = physicalWidthM >= MIN_USABLE_SIDEWALK_M && effectiveWidthM > 0;
  return {
    widthM: round2(widthM),
    physicalWidthM: round2(physicalWidthM),
    effectiveWidthM: round2(effectiveWidthM),
    los: usable ? classifyFlow(vp) : "F",
  };
}

/** 兩側各承擔一半需求；夾在車道中間的行人空間不屬於任何一側 */
function evaluateSides(
  segments: readonly StreetSegment[],
  params: ModelParams,
): StreetMetrics["sides"] {
  const firstVehicle = segments.findIndex(isVehicleSpace);
  if (firstVehicle === -1) {
    // 整條都是行人空間（例如徒步區），兩側共用同一個寬度與全部需求
    const shared = evaluateSide(segments, params.peakPedFlowPph, params);
    return { left: shared, right: shared };
  }
  const lastVehicle = segments.findLastIndex(isVehicleSpace);
  const half = params.peakPedFlowPph / 2;
  return {
    left: evaluateSide(segments.slice(0, firstVehicle), half, params),
    right: evaluateSide(segments.slice(lastVehicle + 1), half, params),
  };
}

function hasBusBay(segments: readonly StreetSegment[]): boolean {
  return segments.some((seg) => seg.kind === "bus-bay");
}

/** 因公車路邊停靠而損失容量的車道：沒有停靠彎的那一側的最外側一般車道 */
function lanesBlockedByBusStops(segments: readonly StreetSegment[]): Set<number> {
  const first = segments.findIndex((seg) => seg.kind === "motor-lane");
  const last = segments.findLastIndex((seg) => seg.kind === "motor-lane");
  const blocked = new Set<number>();
  if (first === -1) return blocked;
  if (first === last) {
    if (!hasBusBay(segments)) blocked.add(first);
    return blocked;
  }
  if (!hasBusBay(segments.slice(0, first))) blocked.add(first);
  if (!hasBusBay(segments.slice(last + 1))) blocked.add(last);
  return blocked;
}

/** 交通部統計處 113 年《機車及自用小客車使用狀況調查報告》表 5：平均每次乘載人數 */
const SCOOTER_OCCUPANCY = 1.27;
/** 路口綠燈占週期的比例（模型假設）；一般車道的 1,100 人／小時也約略是這個比例 */
const GREEN_RATIO = 0.45;

/** 機車道單向運人量，人／小時；《2022 年臺灣公路容量手冊》式 18.1、18.2，兩側皆為標線 */
export function scooterLanePph(widthM: number): number {
  // 手冊的觀測範圍到 W90 = 3.4 m 為止，更寬的不外插
  const w90 = Math.min(widthM + 0.55, 3.4);
  const saturationVph = 6698 + 5385 / (1 + Math.exp(-(w90 - 2.522) / 0.49));
  return Math.round(saturationVph * GREEN_RATIO * SCOOTER_OCCUPANCY);
}

function segmentCapacity(
  segment: StreetSegment,
  blockedByBusStop: boolean,
  params: ModelParams,
): number {
  const spec = SEGMENT_CATALOG[segment.kind];
  if (spec.isPedestrianSpace) return Math.round(spec.basePphpd * (segment.widthM / 2));
  if (segment.kind === "bus-lane") return Math.round(params.busesPerHour * params.busLoad);
  if (segment.kind === "scooter-lane") return scooterLanePph(segment.widthM);
  if (segment.kind === "motor-lane") {
    const occupancyRatio = params.carOccupancy / DEFAULT_MODEL_PARAMS.carOccupancy;
    const remaining = blockedByBusStop ? 1 - params.busStopLossPct / 100 : 1;
    return Math.round(spec.basePphpd * occupancyRatio * remaining);
  }
  return spec.basePphpd;
}

/** 取連續符合條件的元件中總寬最大的一段 */
function longestRun(
  segments: readonly StreetSegment[],
  include: (segment: StreetSegment, index: number) => boolean,
  weigh: (segment: StreetSegment) => number,
): number {
  let current = 0;
  let longest = 0;
  for (const [index, segment] of segments.entries()) {
    current = include(segment, index) ? current + weigh(segment) : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

/**
 * 評估單一街道斷面的運輸學指標與人本安全診斷。
 * 所有公式與模型假設見 docs/MODEL.md。
 */
export function evaluateStreet(
  design: StreetDesign,
  options?: Partial<ModelParams>,
): StreetMetrics {
  const params: ModelParams = { ...DEFAULT_MODEL_PARAMS, ...options };
  const { segments } = design;

  const capacityPph: CapacityBreakdown = {
    pedestrian: 0,
    bike: 0,
    transit: 0,
    motor: 0,
    total: 0,
  };
  const directions = resolveDirections(segments);
  const blocked = lanesBlockedByBusStops(segments);
  let upPph = 0;
  for (const [index, segment] of segments.entries()) {
    const { group } = SEGMENT_CATALOG[segment.kind];
    if (group === "buffer") continue;
    const pph = segmentCapacity(segment, blocked.has(index), params);
    capacityPph[group] += pph;
    capacityPph.total += pph;
    // 人行空間與雙向共用的車道，兩個方向各分一半
    const direction = directions[index] ?? "bi";
    upPph += direction === "bi" ? pph / 2 : direction === "up" ? pph : 0;
  }
  const up = Math.round(upPph);
  const capacityByDirection = { up, down: capacityPph.total - up };

  const usedWidthM = round2(sumWidth(segments));
  const pedestrian = segments.filter((seg) => SEGMENT_CATALOG[seg.kind].isPedestrianSpace);
  const physical = segments.filter((seg) => SEGMENT_CATALOG[seg.kind].isPhysicalSidewalk);
  const motorLanes = segments.filter((seg) => SEGMENT_CATALOG[seg.kind].isMotorVehicleLane);

  // 斷面最左／最右緣連續的行人空間（含標線型人行道）是起訖點，不算進穿越距離
  const firstRoadway = segments.findIndex(isRoadway);
  const lastRoadway = segments.findLastIndex(isRoadway);
  const maxContinuousCrossingM = round2(
    longestRun(
      segments,
      ({ kind }, index) =>
        index >= firstRoadway &&
        index <= lastRoadway &&
        !SEGMENT_CATALOG[kind].isPhysicalSidewalk &&
        kind !== "refuge-island" &&
        kind !== "arcade",
      (seg) => seg.widthM,
    ),
  );

  const sides = evaluateSides(segments, params);
  const worse = Math.max(LOS_ORDER.indexOf(sides.left.los), LOS_ORDER.indexOf(sides.right.los));

  const metrics: Omit<StreetMetrics, "diagnostics"> = {
    rowWidthM: design.rowWidthM,
    usedWidthM,
    remainingWidthM: round2(design.rowWidthM - usedWidthM),
    pedestrianWidthM: round2(sumWidth(pedestrian)),
    physicalSidewalkWidthM: round2(sumWidth(physical)),
    motorWidthM: round2(sumWidth(motorLanes)),
    maxConsecutiveMotorLanes: longestRun(
      segments,
      (seg) => SEGMENT_CATALOG[seg.kind].isMotorVehicleLane,
      () => 1,
    ),
    maxContinuousCrossingM,
    crossingTimeAdultS: round2(maxContinuousCrossingM / ADULT_WALK_SPEED_MPS),
    crossingTimeSeniorS: round2(maxContinuousCrossingM / SENIOR_WALK_SPEED_MPS),
    hasRefugeIsland: segments.some((seg) => seg.kind === "refuge-island"),
    pedestrianLos: LOS_ORDER[worse]!,
    sides,
    capacityPph,
    capacityByDirection,
    peakDirectionPphpd: Math.max(capacityByDirection.up, capacityByDirection.down),
    fireClearWidthM: round2(
      longestRun(segments, (seg) => DRIVABLE_KINDS.has(seg.kind), (seg) => seg.widthM),
    ),
  };

  return { ...metrics, diagnostics: diagnose(design, metrics) };
}
