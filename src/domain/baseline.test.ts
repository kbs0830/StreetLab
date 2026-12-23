import { describe, expect, it } from "vitest";
import { CUSTOM_BASELINE_ID, resolveBaseline } from "./baseline";
import { STREET_PRESETS } from "./presets";
import { encodeStreetParams } from "./url-codec";

const none = { cmp: null, bw: null, bs: null, bn: null };
const { w, s } = encodeStreetParams(STREET_PRESETS[2]!.design);

describe("resolveBaseline", () => {
  it("is off without any params", () => {
    expect(resolveBaseline(none).enabled).toBe(false);
  });

  it("keeps cmp=<preset id> links working", () => {
    const b = resolveBaseline({ ...none, cmp: "nl-crow-20m" });
    expect(b).toMatchObject({ enabled: true, id: "nl-crow-20m", invalid: false });
  });

  it("restores a custom baseline with its name", () => {
    for (const cmp of [CUSTOM_BASELINE_ID, null]) {
      const b = resolveBaseline({ cmp, bw: w, bs: s, bn: "我的基準" });
      expect(b.id).toBe(CUSTOM_BASELINE_ID);
      expect(b.design.name).toBe("我的基準");
      expect(b.design.rowWidthM).toBe(15);
    }
  });

  it("prefers the chosen preset but still offers the custom one", () => {
    const b = resolveBaseline({ cmp: "nl-crow-20m", bw: w, bs: s, bn: null });
    expect(b.id).toBe("nl-crow-20m");
    expect(b.custom?.name).toBe("自訂基準");
  });

  it("falls back to the first preset and flags invalid or partial bw/bs", () => {
    for (const params of [
      { ...none, cmp: CUSTOM_BASELINE_ID, bw: "999", bs: s },
      { ...none, cmp: CUSTOM_BASELINE_ID },
      { ...none, bs: "zz:1" },
    ]) {
      const b = resolveBaseline(params);
      expect(b).toMatchObject({ enabled: true, id: STREET_PRESETS[0]!.id, invalid: true });
    }
  });

  it("flags an unknown preset id", () => {
    const b = resolveBaseline({ ...none, cmp: "toString" });
    expect(b).toMatchObject({ enabled: true, id: STREET_PRESETS[0]!.id, invalid: true });
  });

  it("truncates an over-long baseline name instead of rejecting the design", () => {
    const b = resolveBaseline({ ...none, bw: w, bs: s, bn: "路".repeat(200) });
    expect(b.design.name).toHaveLength(80);
  });
});
