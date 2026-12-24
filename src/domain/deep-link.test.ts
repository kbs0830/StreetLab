import { describe, expect, it } from "vitest";
import { CUSTOM_BASELINE_ID, resolveBaseline } from "./baseline";
import { buildShareQuery, resolveDesign } from "./deep-link";
import { DEFAULT_PRESET, STREET_PRESETS } from "./presets";

const none = { w: null, s: null, preset: null, name: null };
const after = STREET_PRESETS[1]!;

describe("resolveDesign", () => {
  it("uses the default preset without params", () => {
    expect(resolveDesign(none)).toEqual({
      design: DEFAULT_PRESET.design,
      invalidQuery: false,
      unknownPreset: false,
    });
  });

  it("loads a preset by id, with an optional name", () => {
    expect(resolveDesign({ ...none, preset: after.id }).design).toEqual(after.design);
    expect(resolveDesign({ ...none, preset: after.id, name: "博愛路試算" }).design.name).toBe(
      "博愛路試算",
    );
    expect(resolveDesign({ ...none, preset: after.id, name: "  " }).design.name).toBe(
      after.design.name,
    );
    expect(resolveDesign({ ...none, preset: after.id, name: "路".repeat(99) }).design.name).toHaveLength(80);
  });

  it("lets explicit w/s win over preset", () => {
    const r = resolveDesign({ ...none, w: "12", s: "ml:3,ml:3", preset: after.id });
    expect(r.design.rowWidthM).toBe(12);
    expect(r.unknownPreset).toBe(false);
  });

  it("falls back and reports unknown preset ids", () => {
    for (const preset of ["nope", "constructor", "__proto__"]) {
      const r = resolveDesign({ ...none, preset });
      expect(r.design).toEqual(DEFAULT_PRESET.design);
      expect(r.unknownPreset).toBe(true);
    }
  });

  it("flags invalid w/s and still honours a valid preset", () => {
    const r = resolveDesign({ ...none, w: "999", s: "ml:3", preset: after.id });
    expect(r).toMatchObject({ invalidQuery: true, unknownPreset: false });
    expect(r.design).toEqual(after.design);
  });
});

function read(query: string) {
  const q = new URLSearchParams(query);
  return (key: string) => q.get(key);
}

describe("buildShareQuery", () => {
  it("round-trips a design without a baseline", () => {
    const get = read(buildShareQuery(after.design, null));
    const r = resolveDesign({ w: get("w"), s: get("s"), preset: null, name: get("name") });
    expect(r.design.name).toBe(after.design.name);
    expect(r.design.segments).toHaveLength(after.design.segments.length);
    expect(get("cmp")).toBeNull();
  });

  it("round-trips preset and custom baselines", () => {
    expect(read(buildShareQuery(after.design, DEFAULT_PRESET))("cmp")).toBe(DEFAULT_PRESET.id);
    const get = read(
      buildShareQuery(after.design, { id: CUSTOM_BASELINE_ID, design: STREET_PRESETS[2]!.design }),
    );
    const b = resolveBaseline({ cmp: get("cmp"), bw: get("bw"), bs: get("bs"), bn: get("bn") });
    expect(b.id).toBe(CUSTOM_BASELINE_ID);
    expect(b.design.name).toBe(STREET_PRESETS[2]!.design.name);
  });
});
