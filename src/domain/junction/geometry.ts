import { SEGMENT_CATALOG } from "../catalog";
import { resolveDirections } from "../direction";
import type { SegmentKind, StreetDesign, StreetSegment } from "../types";
import type { VehicleId } from "./params";

/** 行穿線寬（枕木紋線段長度）；設置規則第 185 條為 2–8 m，取 3 m 屬模型假設 */
export const CROSSWALK_WIDTH_M = 3;

/** 路口外推可以占用的車行空間：停車、停靠彎、設施帶（模型假設） */
const EXTENDABLE: ReadonlySet<SegmentKind> = new Set(["curb-zone", "bus-bay", "buffer"]);

export interface Stretch {
  /** 由左側緣石線起算 */
  fromM: number;
  toM: number;
}

export interface Approach {
  /** 兩側緣石線之間的寬度 */
  widthM: number;
  /** 路面範圍內的元件，位置由左側緣石線起算 */
  lanes: (Stretch & { kind: SegmentKind; direction: "up" | "down" | "bi" | null })[];
  /** 行人要連續穿越的各段 */
  stages: Stretch[];
  /** 兩側可外推的寬度 */
  availableExtension: { left: number; right: number };
}

function isPedestrian({ kind }: StreetSegment): boolean {
  return SEGMENT_CATALOG[kind].isPedestrianSpace;
}

/** 行人可以停下來的位置；與 metrics.ts 的單次最大穿越距離同一套定義 */
function isRefuge({ kind }: StreetSegment): boolean {
  return SEGMENT_CATALOG[kind].isPhysicalSidewalk || kind === "refuge-island" || kind === "arcade";
}

function extendableRun(segments: readonly StreetSegment[]): number {
  let total = 0;
  for (const seg of segments) {
    if (!EXTENDABLE.has(seg.kind)) break;
    total += seg.widthM;
  }
  return total;
}

/** 緣石線定在斷面兩端連續行人空間的內緣；沒有車行空間時回 null */
export function deriveApproach(design: StreetDesign): Approach | null {
  const first = design.segments.findIndex((seg) => !isPedestrian(seg));
  if (first === -1) return null;
  const last = design.segments.findLastIndex((seg) => !isPedestrian(seg));
  const road = design.segments.slice(first, last + 1);
  const directions = resolveDirections(design.segments).slice(first, last + 1);

  const lanes: Approach["lanes"] = [];
  const stages: Stretch[] = [];
  let cursor = 0;
  let open: Stretch | null = null;
  road.forEach((seg, index) => {
    const fromM = cursor;
    cursor += seg.widthM;
    lanes.push({ kind: seg.kind, direction: directions[index] ?? null, fromM, toM: cursor });
    if (isRefuge(seg)) {
      open = null;
    } else if (open) {
      open.toM = cursor;
    } else {
      open = { fromM, toM: cursor };
      stages.push(open);
    }
  });

  return {
    widthM: cursor,
    lanes,
    stages,
    availableExtension: {
      left: extendableRun(road),
      right: extendableRun(road.toReversed()),
    },
  };
}

export interface Corner {
  radiusM: number;
  /** 進入路段左右兩側的外推量；橫交道路採同一斷面 */
  leftExtM: number;
  rightExtM: number;
  setbackM: number;
}

export function makeCorner(
  approach: Approach,
  { radiusM, setbackM, extensionM }: { radiusM: number; setbackM: number; extensionM: number },
): Corner {
  const { left, right } = approach.availableExtension;
  return {
    radiusM,
    setbackM,
    leftExtM: Math.min(extensionM, left),
    rightExtM: Math.min(extensionM, right),
  };
}

/** 圓弧轉角在距橫交緣石線 t 處，緣石往外退的量 */
export function curbRecessM(radiusM: number, t: number): number {
  if (t >= radiusM) return 0;
  const run = radiusM - Math.max(0, t);
  return radiusM - Math.sqrt(radiusM * radiusM - run * run);
}

/** 外推段的終點（之後以 45 度收回）：涵蓋行穿線與圓弧後再多 1 m */
export function extensionEndM({ setbackM, radiusM }: Corner): number {
  return Math.max(setbackM + CROSSWALK_WIDTH_M, radiusM) + 1;
}

/**
 * 緣石在距橫交緣石線 t 處伸入路面的量（負值表示往外退）。
 * ownExt 是這一側的外推量，crossExt 是轉角另一邊（橫交道路）的外推量。
 */
export function curbInsetM(corner: Corner, ownExt: number, crossExt: number, t: number): number {
  if (t + crossExt < corner.radiusM) return ownExt - curbRecessM(corner.radiusM, t + crossExt);
  const end = extensionEndM(corner);
  return t <= end ? ownExt : Math.max(0, ownExt - (t - end));
}

export interface Crossing {
  /** 各段長度，公尺 */
  stagesM: number[];
  /** 最長的一段 */
  longestM: number;
  /** 路緣到路緣的全長，含庇護島 */
  totalM: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 進入路段行穿線中心線上的穿越距離 */
export function crossingAt(approach: Approach, corner: Corner): Crossing {
  const t = corner.setbackM + (corner.radiusM === 0 ? 0 : CROSSWALK_WIDTH_M / 2);
  // 右側轉角的另一邊是橫交道路的右緣；左側轉角也是（橫交道路靠近這一側的緣石）
  const left = curbInsetM(corner, corner.leftExtM, corner.rightExtM, t);
  const right = curbInsetM(corner, corner.rightExtM, corner.rightExtM, t);
  const stagesM = approach.stages.map(({ fromM, toM }) =>
    round2(
      toM -
        fromM -
        (fromM === 0 ? left : 0) -
        (Math.abs(toM - approach.widthM) < 1e-9 ? right : 0),
    ),
  );
  return {
    stagesM,
    longestM: Math.max(0, ...stagesM),
    totalM: round2(approach.widthM - left - right),
  };
}

/**
 * 右轉車輛在進入路段的車道中心到右側緣石線的距離。
 * 取往路口方向（up 或雙向）最靠右的車道；公車優先用公車道。沒有可用車道時回 null。
 */
export function turningOffsetM(approach: Approach, vehicle: VehicleId): number | null {
  const order: SegmentKind[] =
    vehicle === "bus" ? ["bus-lane", "motor-lane", "scooter-lane"] : ["motor-lane", "bus-lane", "scooter-lane"];
  for (const kind of order) {
    const lane = approach.lanes.findLast(
      (l) => l.kind === kind && (l.direction === "up" || l.direction === "bi"),
    );
    if (lane) return approach.widthM - (lane.fromM + lane.toM) / 2;
  }
  return null;
}

/**
 * 右轉角的座標 (u, v)：u 是離進入路段右側緣石線往路面內的距離，v 是離橫交道路右側緣石線往路面內的距離。
 * 兩者都是右緣，所以外推量相同。回傳該點是否在人行道（緣石外側）。
 */
export function onSidewalk(corner: Corner, u: number, v: number): boolean {
  const ext = corner.rightExtM;
  const r = corner.radiusM;
  if (u >= ext || v >= ext) return false;
  const c = ext - r;
  if (u > c && v > c) return Math.hypot(u - c, v - c) <= r;
  if (u > c) return u < curbInsetM(corner, ext, ext, -v);
  if (v > c) return v < curbInsetM(corner, ext, ext, -u);
  return true;
}
