import { describe, expect, it } from "vitest";
import { parseDraftStore, serializeDraftStore } from "./drafts";
import { STREET_PRESETS } from "./presets";

const draft = { id: "d1", savedAt: 1, design: STREET_PRESETS[0]!.design };

describe("parseDraftStore", () => {
  it("treats a missing key as empty", () => {
    expect(parseDraftStore(null)).toEqual({ drafts: [], unreadable: [] });
  });

  it("round-trips", () => {
    const store = { drafts: [draft], unreadable: [] };
    expect(parseDraftStore(serializeDraftStore(store))).toEqual(store);
  });

  it("returns null for data it cannot understand, so it is never overwritten", () => {
    for (const raw of ["", "{", "null", "[]", '{"version":2,"drafts":[]}', '{"version":1}']) {
      expect(parseDraftStore(raw)).toBeNull();
    }
  });

  it("keeps bad entries aside without losing them", () => {
    const badDirection = {
      id: "d2",
      savedAt: 2,
      design: { name: "x", rowWidthM: 12, segments: [{ id: "a", kind: "sidewalk", widthM: 2, direction: "up" }] },
    };
    const store = parseDraftStore(
      JSON.stringify({ version: 1, drafts: [draft, badDirection, 5, draft] }),
    )!;
    expect(store.drafts).toHaveLength(1);
    expect(store.unreadable).toHaveLength(3);
    expect(JSON.parse(serializeDraftStore(store)).drafts).toHaveLength(4);
  });
});
