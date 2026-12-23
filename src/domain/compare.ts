import { SEGMENT_CATALOG } from "./catalog";
import { flipDirection } from "./direction";
import type {
  LaneDirection,
  ModeGroup,
  SegmentKind,
  StreetMetrics,
  StreetSegment,
} from "./types";

export interface ModeEfficiencyRow {
  group: ModeGroup;
  label: string;
  widthM: number;
  widthSharePct: number;
  capacityPph: number;
  capacitySharePct: number;
}

export interface ComparisonDelta {
  capacityDelta: number;
  capacityPct: number | null;
  seniorCrossingDeltaS: number;
  adultCrossingDeltaS: number;
  physicalSidewalkDeltaM: number;
  /** 基準沒有實體人行道時百分比無定義，回 null */
  physicalSidewalkPct: number | null;
  warningCountDelta: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 計算四種主要運具的「佔用路寬比例 vs. 貢獻運人量比例」
 */
export function computeModeEfficiency(
  segments: readonly StreetSegment[],
  metrics: StreetMetrics,
): ModeEfficiencyRow[] {
  const widths: Record<ModeGroup, number> = {
    pedestrian: 0,
    bike: 0,
    transit: 0,
    motor: 0,
  };

  for (const seg of segments) {
    const spec = SEGMENT_CATALOG[seg.kind];
    if (spec.group !== "buffer") {
      widths[spec.group] += seg.widthM;
    }
  }

  const totalWidth = Math.max(metrics.usedWidthM, 0.01);
  const totalCap = Math.max(metrics.capacityPph.total, 1);

  const labels: Record<ModeGroup, string> = {
    pedestrian: "行人空間",
    bike: "自行車道",
    transit: "大眾運輸（公車／輕軌）",
    motor: "汽機車車道",
  };

  return (["pedestrian", "bike", "transit", "motor"] as const).map((group) => ({
    group,
    label: labels[group],
    widthM: round2(widths[group]),
    widthSharePct: round1((widths[group] / totalWidth) * 100),
    capacityPph: metrics.capacityPph[group],
    capacitySharePct: round1((metrics.capacityPph[group] / totalCap) * 100),
  }));
}

/**
 * 計算改善前後（Before vs. After）的核心運輸指標變化量
 */
export function compareMetrics(
  before: StreetMetrics,
  after: StreetMetrics,
): ComparisonDelta {
  const capacityDelta = after.capacityPph.total - before.capacityPph.total;
  const capacityPct =
    before.capacityPph.total > 0
      ? round1((capacityDelta / before.capacityPph.total) * 100)
      : null;

  return {
    capacityDelta,
    capacityPct,
    seniorCrossingDeltaS: round2(after.crossingTimeSeniorS - before.crossingTimeSeniorS),
    adultCrossingDeltaS: round2(after.crossingTimeAdultS - before.crossingTimeAdultS),
    physicalSidewalkDeltaM: round2(
      after.physicalSidewalkWidthM - before.physicalSidewalkWidthM,
    ),
    physicalSidewalkPct:
      before.physicalSidewalkWidthM > 0
        ? round1(
            ((after.physicalSidewalkWidthM - before.physicalSidewalkWidthM) /
              before.physicalSidewalkWidthM) *
              100,
          )
        : null,
    warningCountDelta: warningCount(after) - warningCount(before),
  };
}

interface DeltaTile {
  id: "capacity" | "crossing" | "sidewalk" | "warnings";
  label: string;
  value: string;
  detail: string;
  improved: boolean;
}

function signed(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toLocaleString("en-US")}`;
}

function warningCount(metrics: StreetMetrics): number {
  return metrics.diagnostics.filter((d) => d.severity === "error" || d.severity === "warn")
    .length;
}

/** 前後對照的四個重點數字；畫面與 PNG 圖卡共用同一份文字 */
export function buildDeltaTiles(before: StreetMetrics, after: StreetMetrics): DeltaTile[] {
  const d = compareMetrics(before, after);
  const sidewalkRange = `${before.physicalSidewalkWidthM}m → ${after.physicalSidewalkWidthM}m`;
  const sidewalkDetail =
    d.physicalSidewalkPct !== null
      ? `${signed(d.physicalSidewalkPct)}% · ${sidewalkRange}`
      : after.physicalSidewalkWidthM > 0
        ? `原本沒有 · ${sidewalkRange}`
        : "原本沒有，目前也沒有";
  const capacityRange = `${before.capacityPph.total.toLocaleString("en-US")} → ${after.capacityPph.total.toLocaleString("en-US")}`;

  return [
    {
      id: "capacity",
      label: "總運人量變化（雙向合計）",
      value: signed(d.capacityDelta),
      detail:
        d.capacityPct !== null ? `${signed(d.capacityPct)}% · ${capacityRange}` : capacityRange,
      improved: d.capacityDelta >= 0,
    },
    {
      id: "crossing",
      label: "高齡過街時間變化",
      value: `${signed(d.seniorCrossingDeltaS)}s`,
      detail: `${before.crossingTimeSeniorS}s → ${after.crossingTimeSeniorS}s`,
      improved: d.seniorCrossingDeltaS <= 0,
    },
    {
      id: "sidewalk",
      label: "實體人行道變化",
      value: `${signed(d.physicalSidewalkDeltaM)}m`,
      detail: sidewalkDetail,
      improved: d.physicalSidewalkDeltaM >= 0,
    },
    {
      id: "warnings",
      label: "安全警告數變化",
      value: `${signed(d.warningCountDelta)} 項`,
      detail: `${warningCount(before)} → ${warningCount(after)} 項`,
      improved: d.warningCountDelta <= 0,
    },
  ];
}

/**
 * 網址只存元件順序，不存 id。用呼叫端記住的 id 對回去，讓 React key、選取與鍵盤焦點跟著元件走；
 * 數量對不上（例如直接改網址）時退回位置編號。
 */
export function withStableIds(
  segments: readonly StreetSegment[],
  ids: readonly string[],
): StreetSegment[] {
  const usable = ids.length === segments.length;
  return segments.map((seg, i) => ({
    ...seg,
    id: (usable ? ids[i] : undefined) ?? `u${i + 1}`,
  }));
}

/**
 * 產生新元件並附加到列表尾端（或指定索引之後）
 */
export function addSegment(
  segments: readonly StreetSegment[],
  kind: SegmentKind,
  afterIndex?: number,
): { segments: StreetSegment[]; addedId: string } {
  if (segments.length >= 24) {
    return { segments: [...segments], addedId: segments[segments.length - 1]?.id ?? "" };
  }
  const spec = SEGMENT_CATALOG[kind];
  const usedIds = new Set(segments.map((s) => s.id));
  let seq = segments.length + 1;
  while (usedIds.has(`seg-${seq}`)) seq += 1;
  const addedId = `seg-${seq}`;
  const nextSeg: StreetSegment = { id: addedId, kind, widthM: spec.defaultWidthM };

  const copy = [...segments];
  if (afterIndex !== undefined && afterIndex >= 0 && afterIndex < copy.length) {
    copy.splice(afterIndex + 1, 0, nextSeg);
  } else {
    copy.push(nextSeg);
  }
  return { segments: copy, addedId };
}

/**
 * 調整指定元件寬度，並夾在 catalog 規範的 minWidthM..maxWidthM 之間
 */
export function resizeSegment(
  segments: readonly StreetSegment[],
  id: string,
  deltaM: number,
): StreetSegment[] {
  return segments.map((seg) => {
    if (seg.id !== id) return seg;
    const spec = SEGMENT_CATALOG[seg.kind];
    const next = round2(
      Math.min(spec.maxWidthM, Math.max(spec.minWidthM, seg.widthM + deltaM)),
    );
    return { ...seg, widthM: next };
  });
}

/** 指定行車方向；null 代表改回依位置自動判斷 */
export function setSegmentDirection(
  segments: readonly StreetSegment[],
  id: string,
  direction: LaneDirection | null,
): StreetSegment[] {
  return segments.map((seg) => {
    if (seg.id !== id) return seg;
    const { direction: _previous, ...rest } = seg;
    return direction ? { ...rest, direction } : rest;
  });
}

/**
 * 移動元件順序（供拖曳與鍵盤左右移共用）
 */
export function moveSegment(
  segments: readonly StreetSegment[],
  fromIndex: number,
  toIndex: number,
): StreetSegment[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= segments.length ||
    toIndex >= segments.length
  ) {
    return [...segments];
  }
  const copy = [...segments];
  const [item] = copy.splice(fromIndex, 1);
  if (!item) return [...segments];
  copy.splice(toIndex, 0, item);
  return copy;
}

/**
 * 刪除指定元件（保留至少 1 個元件）
 */
export function removeSegment(
  segments: readonly StreetSegment[],
  id: string,
): StreetSegment[] {
  if (segments.length <= 1) return [...segments];
  return segments.filter((seg) => seg.id !== id);
}

/**
 * 左右對稱鏡像：取左半段（保留中央庇護島不重複）鏡像複製成對稱街道
 */
export function mirrorLeftHalf(segments: readonly StreetSegment[]): StreetSegment[] {
  if (segments.length === 0) return [];
  const centerIdx = Math.floor(segments.length / 2);
  const center = segments[centerIdx];
  const keepCenter =
    segments.length % 2 === 1 && center?.kind === "refuge-island";
  const leftCount = keepCenter ? centerIdx : Math.ceil(segments.length / 2);
  const left = segments.slice(0, leftCount);
  // 鏡像到對面後，指定過的行車方向也要反過來
  const right = left
    .toReversed()
    .map((seg) => (seg.direction ? { ...seg, direction: flipDirection(seg.direction) } : seg));

  const combined = keepCenter && center ? [...left, center, ...right] : [...left, ...right];
  return combined.slice(0, 24).map((seg, i) => ({ ...seg, id: `m${i + 1}` }));
}
