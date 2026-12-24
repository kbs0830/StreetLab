/**
 * 路權改造挑戰。門檻是遊戲規則，不是法規。
 * 一律以預設模型參數計算，調整進階參數不影響過關與否。
 */
import { STREET_CASES } from "./cases";
import { evaluateClimate } from "./climate";
import { evaluateStreet } from "./metrics";
import { STREET_PRESETS } from "./presets";
import type { PedestrianLos, StreetDesign, StreetMetrics } from "./types";

interface Context {
  design: StreetDesign;
  metrics: StreetMetrics;
}

/** 條件與目前值只帶代號與數值，文字由 i18n 字典產生 */
export type RuleLabel =
  | { key: "fireAccess" | "transit" | "curbZone" | "curbStop" | "bikeClear" | "protectedBike" | "losAB" }
  | {
      key: "fits" | "bothSidewalks" | "seniorCrossing" | "shade" | "pphpdAtLeast" | "pphpdOver" | "permeable" | "motorLanes";
      n: number;
    };

export type RuleValue =
  | { kind: "used"; usedM: number; rowM: number }
  | { kind: "sides"; leftM: number; rightM: number }
  | { kind: "metres" | "seconds" | "places" | "number" | "count"; n: number }
  | { kind: "percent"; n: number | null }
  | { kind: "installed"; ok: boolean }
  | { kind: "bike"; state: "none" | "exposed" | "clear" }
  | { kind: "los"; los: PedestrianLos };

interface Rule {
  label: RuleLabel;
  check: (context: Context) => { ok: boolean; value: RuleValue };
}

export type ChallengeId = "lane12" | "doorzone20" | "transit30" | "school15" | "green40";

export interface Challenge {
  id: ChallengeId;
  rowWidthM: number;
  start: StreetDesign;
  rules: readonly Rule[];
}

function caseBefore(id: string): StreetDesign {
  return STREET_CASES.find((c) => c.id === id)!.before;
}

const BASELINE_20M = STREET_PRESETS.find((p) => p.id === "khh-20m-before")!.design;
const BASELINE_20M_PPHPD = evaluateStreet(BASELINE_20M).peakDirectionPphpd;
const PPHPD_TARGET_20M = Math.ceil(BASELINE_20M_PPHPD * 1.3);

function fits(rowWidthM: number): Rule {
  return {
    label: { key: "fits", n: rowWidthM },
    check: ({ design, metrics }) => ({
      ok: design.rowWidthM === rowWidthM && metrics.usedWidthM <= rowWidthM,
      value: { kind: "used", usedM: metrics.usedWidthM, rowM: design.rowWidthM },
    }),
  };
}

/** 左右兩側（第一個行車元件之前、最後一個之後）都要有夠寬的實體人行道 */
function bothSidewalks(minM: number): Rule {
  return {
    label: { key: "bothSidewalks", n: minM },
    check: ({ design, metrics }) => {
      const widest = (segments: StreetDesign["segments"]) =>
        Math.max(0, ...segments.filter((s) => s.kind === "sidewalk").map((s) => s.widthM));
      const isEdge = (kind: string) =>
        kind === "sidewalk" || kind === "marked-sidewalk" || kind === "arcade" || kind === "buffer";
      const first = design.segments.findIndex((s) => !isEdge(s.kind));
      const last = design.segments.findLastIndex((s) => !isEdge(s.kind));
      const left = widest(first < 0 ? [] : design.segments.slice(0, first));
      const right = widest(last < 0 ? [] : design.segments.slice(last + 1));
      return {
        ok: left >= minM && right >= minM && metrics.physicalSidewalkWidthM > 0,
        value: { kind: "sides", leftM: left, rightM: right },
      };
    },
  };
}

const fireAccess: Rule = {
  label: { key: "fireAccess" },
  check: ({ metrics }) => ({
    ok: metrics.fireClearWidthM >= 3.5,
    value: { kind: "metres", n: metrics.fireClearWidthM },
  }),
};

function seniorCrossing(maxS: number): Rule {
  return {
    label: { key: "seniorCrossing", n: maxS },
    check: ({ metrics }) => ({
      ok: metrics.crossingTimeSeniorS <= maxS,
      value: { kind: "seconds", n: metrics.crossingTimeSeniorS },
    }),
  };
}

function shade(minPct: number): Rule {
  return {
    label: { key: "shade", n: minPct },
    check: ({ design }) => {
      const pct = evaluateClimate(design).shadePct;
      return { ok: pct !== null && pct >= minPct, value: { kind: "percent", n: pct } };
    },
  };
}

const transit: Rule = {
  label: { key: "transit" },
  check: ({ design }) => {
    const ok = design.segments.some((s) => s.kind === "bus-lane" || s.kind === "lrt-lane");
    return { ok, value: { kind: "installed", ok } };
  },
};

export const CHALLENGES: readonly Challenge[] = [
  {
    id: "lane12",
    rowWidthM: 12,
    start: caseBefore("lane-12m-calming"),
    rules: [fits(12), bothSidewalks(1.5), fireAccess],
  },
  {
    id: "doorzone20",
    rowWidthM: 20,
    start: BASELINE_20M,
    rules: [
      fits(20),
      {
        label: { key: "curbZone" },
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "curb-zone").length;
          return { ok: count > 0, value: { kind: "places", n: count } };
        },
      },
      {
        label: { key: "bikeClear" },
        check: ({ design, metrics }) => {
          const hasBike = design.segments.some((s) => s.kind.startsWith("bike-lane"));
          const exposed = metrics.diagnostics.some((d) => d.id === "door-zone");
          return {
            ok: hasBike && !exposed,
            value: { kind: "bike", state: !hasBike ? "none" : exposed ? "exposed" : "clear" },
          };
        },
      },
      seniorCrossing(12),
      fireAccess,
      {
        label: { key: "pphpdAtLeast", n: PPHPD_TARGET_20M },
        check: ({ metrics }) => ({
          ok: metrics.peakDirectionPphpd >= PPHPD_TARGET_20M,
          value: { kind: "number", n: metrics.peakDirectionPphpd },
        }),
      },
    ],
  },
  {
    id: "transit30",
    rowWidthM: 30,
    start: caseBefore("boulevard-30m-lrt"),
    rules: [
      fits(30),
      transit,
      {
        label: { key: "protectedBike" },
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "bike-lane-protected").length;
          return { ok: count > 0, value: { kind: "count", n: count } };
        },
      },
      bothSidewalks(2.5),
      {
        label: { key: "losAB" },
        check: ({ metrics }) => ({
          ok: metrics.pedestrianLos === "A" || metrics.pedestrianLos === "B",
          value: { kind: "los", los: metrics.pedestrianLos },
        }),
      },
      {
        label: { key: "pphpdOver", n: 10_000 },
        check: ({ metrics }) => ({
          ok: metrics.peakDirectionPphpd > 10_000,
          value: { kind: "number", n: metrics.peakDirectionPphpd },
        }),
      },
    ],
  },
  {
    id: "school15",
    rowWidthM: 15,
    start: caseBefore("road-15m-station"),
    rules: [
      fits(15),
      bothSidewalks(2),
      shade(50),
      {
        label: { key: "curbStop" },
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "curb-zone").length;
          return { ok: count > 0, value: { kind: "places", n: count } };
        },
      },
      seniorCrossing(12),
      fireAccess,
    ],
  },
  {
    id: "green40",
    rowWidthM: 40,
    start: caseBefore("boulevard-40m-bus"),
    rules: [
      fits(40),
      transit,
      shade(50),
      {
        label: { key: "permeable", n: 20 },
        check: ({ design }) => {
          const pct = evaluateClimate(design).permeablePct;
          return { ok: pct >= 20, value: { kind: "percent", n: pct } };
        },
      },
      {
        label: { key: "motorLanes", n: 4 },
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "motor-lane").length;
          return { ok: count >= 4, value: { kind: "count", n: count } };
        },
      },
      seniorCrossing(20),
    ],
  },
];

const BY_ID: ReadonlyMap<string, Challenge> = new Map(CHALLENGES.map((c) => [c.id, c]));

/** id 來自網址，查不到回 null */
export function findChallenge(id: string | null): Challenge | null {
  return (id === null ? null : BY_ID.get(id)) ?? null;
}

export function evaluateChallenge(challenge: Challenge, design: StreetDesign) {
  const context = { design, metrics: evaluateStreet(design) };
  const results = challenge.rules.map((rule) => ({ label: rule.label, ...rule.check(context) }));
  const passed = results.filter((r) => r.ok).length;
  return { results, passed, complete: passed === results.length };
}
