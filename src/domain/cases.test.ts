import { describe, expect, it } from "vitest";
import { CASE_BANDS, SCHEMATIC_LABEL, STREET_CASES } from "./cases";
import { SEGMENT_CATALOG } from "./catalog";
import { streetDesignSchema } from "./types";
import { decodeStreetParams, encodeStreetParams } from "./url-codec";

const designs = STREET_CASES.flatMap((c) => [c.before, c.after].map((d) => [c, d] as const));

describe("case library", () => {
  it("has unique ids and at least two cases per band", () => {
    expect(new Set(STREET_CASES.map((c) => c.id)).size).toBe(STREET_CASES.length);
    for (const band of CASE_BANDS) {
      expect(STREET_CASES.filter((c) => c.band === band.id).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("labels every case and design as schematic", () => {
    for (const [c, d] of designs) {
      expect(c.status).toBe(SCHEMATIC_LABEL);
      expect(d.name).toContain(SCHEMATIC_LABEL);
    }
  });

  it("fills its right-of-way exactly, inside the band and catalog limits", () => {
    for (const [c, d] of designs) {
      expect(streetDesignSchema.safeParse(d).success, d.name).toBe(true);
      const band = CASE_BANDS.find((b) => b.id === c.band)!;
      expect(d.rowWidthM, d.name).toBeGreaterThanOrEqual(band.minM);
      expect(d.rowWidthM, d.name).toBeLessThanOrEqual(band.maxM);
      expect(d.segments.reduce((sum, s) => sum + s.widthM, 0), d.name).toBeCloseTo(d.rowWidthM, 6);
      for (const s of d.segments) {
        expect(s.widthM, `${d.name} ${s.kind}`).toBeGreaterThanOrEqual(SEGMENT_CATALOG[s.kind].minWidthM);
        expect(s.widthM, `${d.name} ${s.kind}`).toBeLessThanOrEqual(SEGMENT_CATALOG[s.kind].maxWidthM);
      }
    }
  });

  it("survives a round trip through the URL", () => {
    for (const [, d] of designs) {
      const { w, s } = encodeStreetParams(d);
      expect(decodeStreetParams(w, s, d.name)?.segments.length).toBe(d.segments.length);
    }
  });
});
