import { zh } from "../i18n/zh";
import { describe, expect, it } from "vitest";
import {
  designFileName,
  MAX_DESIGN_FILE_BYTES,
  parseDesignFile,
  serializeDesignFile,
} from "./design-file";
import { STREET_PRESETS } from "./presets";

const base = STREET_PRESETS[1]!.design;

function parse(design: object, version: unknown = 1) {
  return parseDesignFile(JSON.stringify({ version, design }));
}

function errorOf(design: object, version?: unknown) {
  const result = parse(design, version);
  return result.ok ? "" : zh.fileError(result.error);
}

const one = (segment: object) => ({ name: "a", rowWidthM: 12, segments: [segment] });

describe("parseDesignFile", () => {
  it("round-trips every preset and renumbers ids", () => {
    for (const preset of STREET_PRESETS) {
      const result = parseDesignFile(serializeDesignFile(preset.design));
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(result.design.segments.map((s) => s.id)[0]).toBe("i1");
      expect(result.design.segments.map((s) => s.widthM)).toEqual(
        preset.design.segments.map((s) => s.widthM),
      );
    }
  });

  it("does not require ids and ignores duplicated ones", () => {
    const result = parse({
      ...base,
      segments: [
        { kind: "sidewalk", widthM: 2 },
        { id: "x", kind: "motor-lane", widthM: 3, direction: "up" },
        { id: "x", kind: "motor-lane", widthM: 3 },
      ],
    });
    expect(result.ok && result.design.segments.map((s) => s.id)).toEqual(["i1", "i2", "i3"]);
  });

  it("rejects bad files with a readable reason", () => {
    expect(parseDesignFile("{").ok).toBe(false);
    expect(parseDesignFile("null").ok).toBe(false);
    expect(parseDesignFile(" ".repeat(MAX_DESIGN_FILE_BYTES + 1))).toMatchObject({
      error: { id: "tooLarge" },
    });
    expect(errorOf(base, 2)).toContain("version");
    expect(errorOf({ ...base, name: "  " })).toContain("設計名稱");
    expect(errorOf({ ...base, rowWidthM: 41 })).toContain("路權寬度");
    expect(errorOf({ ...base, segments: [] })).toContain("1 到 24");
    expect(errorOf({ ...base, segments: Array(25).fill(base.segments[0]) })).toContain("1 到 24");
    expect(errorOf(one({ kind: "constructor", widthM: 2 }))).toContain("第 1 段的元件種類");
    expect(errorOf(one({ kind: "sidewalk", widthM: "2" }))).toContain("第 1 段的寬度");
    expect(errorOf(one({ kind: "motor-lane", widthM: 3, direction: "left" }))).toContain("行車方向");
  });

  it("refuses widths and directions that the editor would refuse", () => {
    // schema 允許 0.5–12 m，但各元件的可調範圍更窄
    expect(errorOf(one({ kind: "motor-lane", widthM: 2.5 }))).toContain("2.8 到 4.5");
    expect(errorOf(one({ kind: "sidewalk", widthM: 6.25 }))).toContain("1 到 6");
    expect(parse(one({ kind: "motor-lane", widthM: 2.8 })).ok).toBe(true);
    expect(parse(one({ kind: "motor-lane", widthM: 4.5 })).ok).toBe(true);
    expect(errorOf(one({ kind: "sidewalk", widthM: 2, direction: "up" }))).toContain("沒有行車方向");
  });
});

describe("designFileName", () => {
  it("replaces characters that file systems refuse", () => {
    expect(designFileName('方案 A: 公車/優先?')).toBe("方案 A_ 公車_優先_.streetlab.json");
    expect(designFileName("  ")).toBe("design.streetlab.json");
  });
});
