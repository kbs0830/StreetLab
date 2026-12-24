/**
 * 步行遮蔭與透水比例。幾何與假設見 docs/MODEL.md §5。
 * 只做斷面上的正午垂直投影：太陽在正上方，遮蔭範圍就是樹冠與騎樓的水平寬度。
 */
import { SEGMENT_CATALOG } from "./catalog";
import type { StreetDesign, StreetSegment } from "./types";

/** 樹冠半徑（模型假設（未查證）） */
export const CROWN_RADIUS_M = 2;
/** 設施帶或庇護島達到這個寬度才假設種得下行道樹（模型假設（未查證）） */
export const MIN_PLANTING_WIDTH_M = 0.75;
/** 庇護島扣掉行人停等的鋪面後，可綠化的比例（模型假設（未查證）） */
export const REFUGE_GREEN_FRACTION = 0.5;

/** 由斷面左緣起算的公尺區間 */
interface Interval {
  fromM: number;
  toM: number;
}

interface ClimateMetrics {
  /** 行人空間受遮蔽的寬度占比（0–100）；沒有行人空間時為 null */
  shadePct: number | null;
  shadedWidthM: number;
  /** 透水／綠地占路權的比例（0–100） */
  permeablePct: number;
  pavedPct: number;
  /** 合併後的遮蔽範圍，含落在車道上的樹冠 */
  shade: Interval[];
}

interface ClimateOptions {
  /** 實體人行道採透水鋪面 */
  permeableSidewalk?: boolean;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function isPlanted({ kind, widthM }: StreetSegment): boolean {
  return (kind === "buffer" || kind === "refuge-island") && widthM >= MIN_PLANTING_WIDTH_M;
}

/** 有沒有任何遮蔭來源：騎樓，或種得下行道樹的設施帶／庇護島 */
export function hasShadeSource(segments: readonly StreetSegment[]): boolean {
  return segments.some((seg) => seg.kind === "arcade" || isPlanted(seg));
}

function merge(intervals: Interval[]): Interval[] {
  const merged: Interval[] = [];
  for (const next of intervals.toSorted((a, b) => a.fromM - b.fromM)) {
    const last = merged.at(-1);
    if (last && next.fromM <= last.toM) last.toM = Math.max(last.toM, next.toM);
    else merged.push({ ...next });
  }
  return merged;
}

export function evaluateClimate(
  design: StreetDesign,
  { permeableSidewalk = false }: ClimateOptions = {},
): ClimateMetrics {
  let cursor = 0;
  const placed = design.segments.map((seg) => {
    const fromM = cursor;
    cursor += seg.widthM;
    return { seg, fromM, toM: cursor };
  });
  // 超寬時以實際配置寬度為準，比例才不會超過 100%；沒排滿的部分視為不透水
  const totalM = Math.max(design.rowWidthM, cursor);

  const covers: Interval[] = [];
  for (const { seg, fromM, toM } of placed) {
    if (seg.kind === "arcade") covers.push({ fromM, toM });
    if (isPlanted(seg)) {
      const center = (fromM + toM) / 2;
      covers.push({
        fromM: Math.max(0, center - CROWN_RADIUS_M),
        toM: Math.min(totalM, center + CROWN_RADIUS_M),
      });
    }
  }
  const shade = merge(covers);

  let pedestrianM = 0;
  let shadedM = 0;
  let permeableM = 0;
  for (const { seg, fromM, toM } of placed) {
    if (SEGMENT_CATALOG[seg.kind].isPedestrianSpace) {
      pedestrianM += seg.widthM;
      for (const cover of shade) {
        shadedM += Math.max(0, Math.min(toM, cover.toM) - Math.max(fromM, cover.fromM));
      }
    }
    if (seg.kind === "buffer") permeableM += seg.widthM;
    if (seg.kind === "refuge-island") permeableM += seg.widthM * REFUGE_GREEN_FRACTION;
    if (seg.kind === "sidewalk" && permeableSidewalk) permeableM += seg.widthM;
  }

  const permeablePct = round1(Math.min(100, (permeableM / totalM) * 100));
  return {
    shadePct: pedestrianM > 0 ? round1(Math.min(100, (shadedM / pedestrianM) * 100)) : null,
    shadedWidthM: round2(shadedM),
    permeablePct,
    pavedPct: round1(100 - permeablePct),
    shade,
  };
}
