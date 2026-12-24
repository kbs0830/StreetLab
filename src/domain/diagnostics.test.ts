import { zh } from "../i18n/zh";
import { describe, expect, it } from "vitest";
import { evaluateStreet } from "./metrics";
import { STREET_PRESETS } from "./presets";
import { RULES } from "./rules";
import type { SegmentKind } from "./types";

type Lane = readonly [SegmentKind, number];

function find(id: string, lanes: readonly Lane[], rowWidthM = 20) {
  return evaluateStreet({
    name: "rules",
    rowWidthM,
    segments: lanes.map(([kind, widthM], i) => ({ id: `s${i}`, kind, widthM })),
  }).diagnostics.find((d) => d.id === id);
}

describe("fire access", () => {
  it("passes on contiguous drivable width and names the 4 m rule for taller buildings", () => {
    expect(find("fire-access", [["motor-lane", 3], ["motor-lane", 3]])?.severity).toBe("pass");
    const between = find("fire-access", [["motor-lane", 3.5]]);
    expect(between?.severity).toBe("pass");
    expect(zh.diagnostics["fire-access"](between as never).detail).toContain("六層以上");
    expect(zh.diagnostics["fire-access"](find("fire-access", [["motor-lane", 4]]) as never).detail).not.toContain(
      "六層以上",
    );
  });

  it("warns when islands, parking or protected bike lanes break the width", () => {
    for (const kind of ["refuge-island", "curb-zone", "bike-lane-protected"] as const) {
      const hit = find("fire-access", [["motor-lane", 3], [kind, 2], ["motor-lane", 3]]);
      expect(hit?.severity, kind).toBe("warn");
    }
    // 標線自行車道沒有實體阻隔，可以併入
    expect(
      find("fire-access", [["motor-lane", 3], ["bike-lane-painted", 1.5]])?.severity,
    ).toBe("pass");
  });
});

describe("door zone", () => {
  it("warns without a 0.75 m buffer between bikes and parking, on either side", () => {
    expect(find("door-zone", [["bike-lane-protected", 1.5], ["curb-zone", 2]])).toBeDefined();
    expect(find("door-zone", [["curb-zone", 2], ["bike-lane-painted", 1.5]])).toBeDefined();
    expect(
      zh.diagnostics["door-zone"](
        find("door-zone", [["bike-lane-painted", 1.5], ["buffer", 0.5], ["curb-zone", 2]]) as never,
      ).detail,
    ).toContain("0.5 m");
  });

  it("accepts a 0.75 m buffer, split buffers, or no parking next to the lane", () => {
    expect(
      find("door-zone", [["bike-lane-painted", 1.5], ["buffer", 0.75], ["curb-zone", 2]]),
    ).toBeUndefined();
    expect(
      find("door-zone", [
        ["bike-lane-painted", 1.5],
        ["buffer", 0.5],
        ["buffer", 0.5],
        ["curb-zone", 2],
      ]),
    ).toBeUndefined();
    expect(
      find("door-zone", [["bike-lane-painted", 1.5], ["motor-lane", 3], ["curb-zone", 2]]),
    ).toBeUndefined();
  });
});

describe("refuge island width", () => {
  it("warns below the 1.5 m code value and only advises up to 1.8 m", () => {
    expect(find("narrow-refuge-island", [["refuge-island", 1.25]])?.severity).toBe("warn");
    expect(find("narrow-refuge-island", [["refuge-island", 1.5]])?.severity).toBe("info");
    expect(find("narrow-refuge-island", [["refuge-island", 1.8]])).toBeUndefined();
    expect(find("narrow-refuge-island", [["motor-lane", 3]])).toBeUndefined();
  });
});

describe("sidewalk context", () => {
  it("flags painted sidewalks directly beside lanes of 3.25 m or more", () => {
    const id = "marked-sidewalk-exposed";
    expect(find(id, [["marked-sidewalk", 1.5], ["motor-lane", 3.25]])).toBeDefined();
    expect(find(id, [["marked-sidewalk", 1.5], ["motor-lane", 3]])).toBeUndefined();
    expect(
      find(id, [["marked-sidewalk", 1.5], ["buffer", 0.5], ["motor-lane", 3.5]]),
    ).toBeUndefined();
  });

  it("notes sidewalks under 2 m without an adjacent furnishing strip", () => {
    const id = "sidewalk-without-buffer";
    expect(find(id, [["sidewalk", 1.75], ["motor-lane", 3]])?.severity).toBe("info");
    expect(find(id, [["sidewalk", 1.75], ["buffer", 0.75]])).toBeUndefined();
    expect(find(id, [["sidewalk", 2], ["motor-lane", 3]])).toBeUndefined();
  });
});

describe("narrow lanes", () => {
  it("covers each lane kind at its own limit", () => {
    const limits: Lane[] = [
      ["motor-lane", 2.8],
      ["bus-lane", 3],
      ["lrt-lane", 3.2],
      ["scooter-lane", 1.5],
      ["left-turn-lane", 2.7],
      ["bus-bay", 3],
    ];
    for (const [kind, limit] of limits) {
      expect(find("narrow-lane", [[kind, limit]]), kind).toBeUndefined();
      expect(find("narrow-lane", [[kind, limit - 0.1]]), kind).toBeDefined();
    }
  });
});

describe("rule registry", () => {
  it("documents every rule, with a link whenever it claims a source", () => {
    for (const [id, rule] of Object.entries(RULES)) {
      expect(zh.rules[id as keyof typeof zh.rules].basis, id).not.toBe("");
      if (rule.status !== "assumption") expect("url" in rule, id).toBe(true);
    }
  });

  it("keeps the redesigned Kaohsiung preset out of the door zone", () => {
    const after = STREET_PRESETS.find((p) => p.id === "khh-20m-after")!.design;
    const ids = evaluateStreet(after).diagnostics.map((d) => d.id);
    expect(ids).not.toContain("door-zone");
  });
});
