import { describe, expect, it } from "vitest";
import { SEGMENT_CATALOG } from "./catalog";
import { CHALLENGES, evaluateChallenge, findChallenge } from "./challenges";
import { STREET_PRESETS } from "./presets";
import type { SegmentKind, StreetDesign } from "./types";

type Lane = readonly [SegmentKind, number];

function street(rowWidthM: number, lanes: readonly Lane[]): StreetDesign {
  return {
    name: "challenge",
    rowWidthM,
    segments: lanes.map(([kind, widthM], i) => ({ id: `s${i}`, kind, widthM })),
  };
}

const mirrored = (half: readonly Lane[], center: Lane): Lane[] => [
  ...half,
  center,
  ...half.toReversed(),
];

const SOLUTIONS: Record<string, { pass: StreetDesign; fail: StreetDesign }> = {
  lane12: {
    pass: street(12, [["sidewalk", 2], ["motor-lane", 3.5], ["sidewalk", 2]]),
    fail: street(12, [["sidewalk", 2], ["motor-lane", 3.25], ["sidewalk", 2]]),
  },
  doorzone20: {
    pass: street(20, [
      ["sidewalk", 2.5],
      ["bike-lane-protected", 1.5],
      ["buffer", 0.75],
      ["curb-zone", 2],
      ["motor-lane", 3.5],
      ["refuge-island", 1.5],
      ["motor-lane", 3.5],
      ["bike-lane-protected", 1.5],
      ["buffer", 0.75],
      ["sidewalk", 2.5],
    ]),
    fail: street(20, [
      ["sidewalk", 2.5],
      ["bike-lane-protected", 1.5],
      ["curb-zone", 2],
      ["motor-lane", 3],
      ["refuge-island", 2],
      ["motor-lane", 3],
      ["sidewalk", 3],
    ]),
  },
  transit30: {
    pass: street(
      30,
      mirrored(
        [["sidewalk", 3], ["buffer", 1.5], ["bike-lane-protected", 2], ["motor-lane", 3], ["bus-lane", 3.25]],
        ["refuge-island", 2.5],
      ),
    ),
    fail: street(
      30,
      mirrored(
        [["sidewalk", 2], ["buffer", 2.5], ["motor-lane", 3], ["motor-lane", 3], ["bus-lane", 3.25]],
        ["refuge-island", 2.5],
      ),
    ),
  },
  school15: {
    pass: street(15, [
      ["sidewalk", 2.75],
      ["buffer", 0.75],
      ["curb-zone", 2],
      ["motor-lane", 3],
      ["motor-lane", 3],
      ["buffer", 0.75],
      ["sidewalk", 2.75],
    ]),
    fail: street(15, [
      ["sidewalk", 3.5],
      ["buffer", 0.5],
      ["curb-zone", 2],
      ["motor-lane", 3],
      ["motor-lane", 3],
      ["buffer", 0.5],
      ["sidewalk", 2.5],
    ]),
  },
  green40: {
    pass: street(
      40,
      mirrored(
        [
          ["sidewalk", 3],
          ["buffer", 1],
          ["bike-lane-protected", 2.5],
          ["buffer", 2.5],
          ["motor-lane", 3],
          ["motor-lane", 3],
          ["bus-lane", 3.25],
        ],
        ["refuge-island", 3.5],
      ),
    ),
    fail: street(
      40,
      mirrored([["sidewalk", 6], ["motor-lane", 3.5], ["motor-lane", 3.5], ["bus-lane", 3.5]], ["buffer", 3]),
    ),
  },
};

describe("challenges", () => {
  it("offers five with a solution listed for each", () => {
    expect(CHALLENGES.map((c) => c.id)).toEqual(Object.keys(SOLUTIONS));
  });

  for (const challenge of CHALLENGES) {
    describe(challenge.id, () => {
      const { pass, fail } = SOLUTIONS[challenge.id]!;

      it("can be passed within catalog limits", () => {
        for (const s of pass.segments) {
          expect(s.widthM).toBeGreaterThanOrEqual(SEGMENT_CATALOG[s.kind].minWidthM);
          expect(s.widthM).toBeLessThanOrEqual(SEGMENT_CATALOG[s.kind].maxWidthM);
        }
        const result = evaluateChallenge(challenge, pass);
        expect(result.results.filter((r) => !r.ok)).toEqual([]);
        expect(result.complete).toBe(true);
      });

      it("rejects a near miss and is not solved at the start", () => {
        expect(evaluateChallenge(challenge, fail).complete).toBe(false);
        expect(challenge.start.rowWidthM).toBe(challenge.rowWidthM);
        expect(evaluateChallenge(challenge, challenge.start).complete).toBe(false);
      });

      it("fails when the right-of-way is changed", () => {
        const widened = { ...pass, rowWidthM: pass.rowWidthM === 40 ? 39 : pass.rowWidthM + 1 };
        expect(evaluateChallenge(challenge, widened).complete).toBe(false);
      });
    });
  }

  it("ignores unknown ids from the URL", () => {
    expect(findChallenge("constructor")).toBeNull();
    expect(findChallenge(null)).toBeNull();
    expect(findChallenge("lane12")?.rowWidthM).toBe(12);
  });
});

it("內建模板不能直接過關", () => {
  const solved = CHALLENGES.flatMap((challenge) =>
    STREET_PRESETS.filter((preset) => evaluateChallenge(challenge, preset.design).complete).map(
      (preset) => `${challenge.id}：${preset.id}`,
    ),
  );
  expect(solved).toEqual([]);
});
