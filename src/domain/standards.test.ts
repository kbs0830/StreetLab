import { describe, expect, it } from "vitest";
import { en } from "../i18n/en";
import { ja } from "../i18n/ja";
import { zh } from "../i18n/zh";
import { checkStandard, parseStandard, type StandardId } from "./standards";
import type { SegmentKind, StreetDesign } from "./types";

function one(kind: SegmentKind, widthM: number, rowWidthM = 20): StreetDesign {
  return { name: "t", rowWidthM, segments: [{ id: "a", kind, widthM }] };
}

function verdict(standard: StandardId, kind: SegmentKind, widthM: number, rowWidthM?: number) {
  const item = kind === "motor-lane" ? "lane" : kind === "sidewalk" ? "sidewalk" : "cycle";
  return checkStandard(standard, one(kind, widthM, rowWidthM)).find((c) => c.item === item)!.verdict;
}

describe("checkStandard", () => {
  it.each([
    ["tw", "motor-lane", 3.25, "met"],
    ["tw", "motor-lane", 2.8, "not-comparable"],
    ["tw", "motor-lane", 2.75, "not-met"],
    ["tw", "sidewalk", 1.5, "met"],
    ["tw", "sidewalk", 1.25, "not-met"],
    ["tw", "bike-lane-protected", 1.25, "met"],
    ["jp", "motor-lane", 3, "not-comparable"],
    ["jp", "sidewalk", 3.5, "met"],
    ["jp", "sidewalk", 2, "not-comparable"],
    ["jp", "sidewalk", 1.75, "not-met"],
    ["jp", "bike-lane-protected", 2, "met"],
    ["jp", "bike-lane-protected", 1.5, "not-comparable"],
    ["jp", "bike-lane-protected", 1.25, "not-met"],
    ["nl", "bike-lane-protected", 2.5, "met"],
    ["nl", "bike-lane-protected", 2, "not-met"],
    ["nl", "motor-lane", 3, "not-comparable"],
    ["nl", "sidewalk", 3, "not-comparable"],
  ] as const)("%s %s %s → %s", (standard, kind, widthM, expected) => {
    expect(verdict(standard, kind, widthM)).toBe(expected);
  });

  it("uses the narrow-road sidewalk limit at 12 m and below", () => {
    expect(verdict("tw", "sidewalk", 1.25, 12)).toBe("met");
    expect(verdict("tw", "sidewalk", 1, 12)).toBe("not-comparable");
  });

  it("does not pass or fail an element that is not there", () => {
    const [lane] = checkStandard("tw", one("sidewalk", 2));
    expect(lane).toMatchObject({ verdict: "not-comparable", reason: "absent", widthM: null });
  });

  it("ignores unknown URL values", () => {
    expect(parseStandard("jp")).toBe("jp");
    expect(parseStandard("constructor")).toBe("tw");
    expect(parseStandard(null)).toBe("tw");
  });
});

describe("dictionaries", () => {
  it("have no empty values", () => {
    const empty: string[] = [];
    // 允許留空：沒有第二語言標示、沒有查到的出處、沒有單位的參數
    const allowed = /\.(alt|unit)$|^standards\.sources\.nl\.(lane|sidewalk)$/;
    const walk = (value: unknown, path: string) => {
      if (typeof value === "string") {
        if (!value.trim() && !allowed.test(path)) empty.push(path);
      } else if (value && typeof value === "object") {
        for (const [key, child] of Object.entries(value)) {
          walk(child, path ? `${path}.${key}` : key);
        }
      }
    };
    for (const dict of [zh, en, ja]) walk(dict, "");
    expect(empty).toEqual([]);
  });
});
