import { describe, expect, it } from "vitest";
import { STREET_PRESETS } from "./presets";
import { decodeStreetParams, encodeStreetParams } from "./url-codec";

describe("url-codec", () => {
  it("round-trips every preset cleanly", () => {
    for (const preset of STREET_PRESETS) {
      const encoded = encodeStreetParams(preset.design);
      const decoded = decodeStreetParams(encoded.w, encoded.s, preset.design.name);
      expect(decoded, preset.id).not.toBeNull();
      expect(decoded?.rowWidthM).toBe(preset.design.rowWidthM);
      expect(decoded?.segments.map((s) => [s.kind, s.widthM])).toEqual(
        preset.design.segments.map((s) => [s.kind, s.widthM]),
      );
    }
  });

  it("rejects malformed or out-of-range query params safely", () => {
    expect(decodeStreetParams("999", "sw:2.5")).toBeNull();
    expect(decodeStreetParams("20", "unknown:3")).toBeNull();
    expect(decodeStreetParams("20", "sw:-1")).toBeNull();
    expect(decodeStreetParams(null, "sw:2.5")).toBeNull();
  });
});
