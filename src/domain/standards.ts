/**
 * 各國寬度要求對照（獨立於 diagnostics.ts 的台灣診斷）。
 * 只放讀過一手文件的數值，出處與原文摘要見 docs/MODEL.md §8；文字在 i18n 字典。
 */
import type { SegmentKind, StreetDesign } from "./types";

export const STANDARD_IDS = ["tw", "jp", "nl"] as const;
export type StandardId = (typeof STANDARD_IDS)[number];
export const CHECK_ITEMS = ["lane", "sidewalk", "cycle"] as const;
export type CheckItem = (typeof CHECK_ITEMS)[number];
export type Verdict = "met" | "not-met" | "not-comparable";
export type CheckReason =
  | "meets"
  | "below"
  | "absent"
  | "road-class"
  | "approval"
  | "volume"
  | "exception"
  | "unverified";

export interface StandardCheck {
  item: CheckItem;
  verdict: Verdict;
  reason: CheckReason;
  /** 斷面中該類元件最窄的寬度；沒有這個元件時為 null */
  widthM: number | null;
  /** 沒有查到可引用的文件時為 null */
  url: string | null;
}

const TW_URL = "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070156";
const JP_URL = "https://laws.e-gov.go.jp/law/345CO0000000320";
const NL_CYCLE_URL = "https://www.crow.nl/actueel/crow-manual-updates-bike-lane-width-recommendation/";

const KIND: Record<CheckItem, SegmentKind> = {
  lane: "motor-lane",
  sidewalk: "sidewalk",
  cycle: "bike-lane-protected",
};

interface Limit {
  /** 達到即符合 */
  metM: number;
  /** 低於即不符合；介於兩者之間無法判定 */
  failM: number;
  between?: CheckReason;
}

function limits(standard: StandardId, item: CheckItem, rowWidthM: number): Limit | null {
  if (standard === "tw") {
    if (item === "lane") return { metM: 3.25, failM: 2.8, between: "road-class" };
    if (item === "cycle") return { metM: 1.2, failM: 1.2 };
    // 第 16 條：路寬 12 m 以下為 1.2 m，經主管機關同意可到 0.9 m
    return rowWidthM <= 12
      ? { metM: 1.2, failM: 0.9, between: "approval" }
      : { metM: 1.5, failM: 1.5 };
  }
  if (standard === "jp") {
    if (item === "lane") return { metM: 3.25, failM: 2.75, between: "road-class" };
    if (item === "sidewalk") return { metM: 3.5, failM: 2, between: "volume" };
    return { metM: 2, failM: 1.5, between: "exception" };
  }
  return item === "cycle" ? { metM: 2.3, failM: 2.3 } : null;
}

function sourceUrl(standard: StandardId, item: CheckItem): string | null {
  if (standard === "tw") return TW_URL;
  if (standard === "jp") return JP_URL;
  return item === "cycle" ? NL_CYCLE_URL : null;
}

/** 網址參數；不認得的值當作台灣 */
export function parseStandard(value: string | null): StandardId {
  return STANDARD_IDS.find((id) => id === value) ?? "tw";
}

export function checkStandard(standard: StandardId, design: StreetDesign): StandardCheck[] {
  return CHECK_ITEMS.map((item) => {
    const widths = design.segments.filter((s) => s.kind === KIND[item]).map((s) => s.widthM);
    const widthM = widths.length > 0 ? Math.min(...widths) : null;
    const url = sourceUrl(standard, item);
    const result = (verdict: Verdict, reason: CheckReason) => ({ item, verdict, reason, widthM, url });
    const limit = limits(standard, item, design.rowWidthM);
    if (!limit) return result("not-comparable", "unverified");
    if (widthM === null) return result("not-comparable", "absent");
    if (widthM >= limit.metM) return result("met", "meets");
    if (widthM < limit.failM) return result("not-met", "below");
    return result("not-comparable", limit.between!);
  });
}
