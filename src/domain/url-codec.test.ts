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

  it("round-trips lane directions and leaves links without them unchanged", () => {
    const s = "sw:2.5,ml:3:d,ml:3:u,sc:2:b,ml:3";
    const decoded = decodeStreetParams("20", s)!;
    expect(decoded.segments.map((seg) => seg.direction)).toEqual([
      undefined,
      "down",
      "up",
      "bi",
      undefined,
    ]);
    expect(encodeStreetParams(decoded).s).toBe(s);
  });

  it("rejects unknown directions, directions on sidewalks, and extra fields", () => {
    for (const s of ["ml:3:x", "ml:3:", "sw:2.5:u", "ml:3:u:1"]) {
      expect(decodeStreetParams("20", s), s).toBeNull();
    }
  });

  it("treats built-in object property names as unknown codes", () => {
    for (const code of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      for (const s of [`${code}:3`, `${code}:3:u`, `ml:3:${code}`]) {
        expect(decodeStreetParams("20", s), s).toBeNull();
      }
    }
  });

  it("rejects malformed or out-of-range query params safely", () => {
    expect(decodeStreetParams("999", "sw:2.5")).toBeNull();
    expect(decodeStreetParams("20", "unknown:3")).toBeNull();
    expect(decodeStreetParams("20", "sw:-1")).toBeNull();
    expect(decodeStreetParams(null, "sw:2.5")).toBeNull();
  });
});
