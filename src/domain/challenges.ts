/**
 * 路權改造挑戰。門檻是遊戲規則，不是法規。
 * 一律以預設模型參數計算，調整進階參數不影響過關與否。
 */
import { STREET_CASES } from "./cases";
import { evaluateClimate } from "./climate";
import { evaluateStreet } from "./metrics";
import { STREET_PRESETS } from "./presets";
import type { StreetDesign, StreetMetrics } from "./types";

interface Context {
  design: StreetDesign;
  metrics: StreetMetrics;
}

interface Rule {
  label: string;
  check: (context: Context) => { ok: boolean; value: string };
}

export interface Challenge {
  id: string;
  title: string;
  summary: string;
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
    label: `路權維持 ${rowWidthM} m，且配置不超出`,
    check: ({ design, metrics }) => ({
      ok: design.rowWidthM === rowWidthM && metrics.usedWidthM <= rowWidthM,
      value: `已用 ${metrics.usedWidthM}／${design.rowWidthM} m`,
    }),
  };
}

/** 左右兩側（第一個行車元件之前、最後一個之後）都要有夠寬的實體人行道 */
function bothSidewalks(minM: number): Rule {
  return {
    label: `左右兩側都有 ${minM} m 以上的實體人行道`,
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
        value: `左 ${left} m、右 ${right} m`,
      };
    },
  };
}

const fireAccess: Rule = {
  label: "連續行車淨寬 3.5 m 以上（消防車通行）",
  check: ({ metrics }) => ({
    ok: metrics.fireClearWidthM >= 3.5,
    value: `${metrics.fireClearWidthM} m`,
  }),
};

function seniorCrossing(maxS: number): Rule {
  return {
    label: `高齡者單次過街 ${maxS} 秒以內`,
    check: ({ metrics }) => ({
      ok: metrics.crossingTimeSeniorS <= maxS,
      value: `${metrics.crossingTimeSeniorS} 秒`,
    }),
  };
}

function shade(minPct: number): Rule {
  return {
    label: `行人空間遮蔭率 ${minPct}% 以上`,
    check: ({ design }) => {
      const pct = evaluateClimate(design).shadePct;
      return { ok: pct !== null && pct >= minPct, value: pct === null ? "沒有行人空間" : `${pct}%` };
    },
  };
}

const transit: Rule = {
  label: "設有公車專用道或輕軌",
  check: ({ design }) => {
    const ok = design.segments.some((s) => s.kind === "bus-lane" || s.kind === "lrt-lane");
    return { ok, value: ok ? "已設置" : "尚未設置" };
  },
};

export const CHALLENGES: readonly Challenge[] = [
  {
    id: "lane12",
    title: "12m 巷弄通學路",
    summary: "讓輪椅在兩側都走得通，消防車也進得來。",
    rowWidthM: 12,
    start: caseBefore("lane-12m-calming"),
    rules: [fits(12), bothSidewalks(1.5), fireAccess],
  },
  {
    id: "doorzone20",
    title: "20m 商業街解除開門風險",
    summary: "保留臨停卸貨，讓自行車避開車門，並縮短過街。",
    rowWidthM: 20,
    start: BASELINE_20M,
    rules: [
      fits(20),
      {
        label: "至少一側有停車／臨停卸貨彎",
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "curb-zone").length;
          return { ok: count > 0, value: `${count} 處` };
        },
      },
      {
        label: "有自行車道，且不在開門區",
        check: ({ design, metrics }) => {
          const hasBike = design.segments.some((s) => s.kind.startsWith("bike-lane"));
          const exposed = metrics.diagnostics.some((d) => d.id === "door-zone");
          return {
            ok: hasBike && !exposed,
            value: !hasBike ? "沒有自行車道" : exposed ? "位於開門區" : "緩衝足夠",
          };
        },
      },
      seniorCrossing(12),
      fireAccess,
      {
        label: `單向最大運人量 ${PPHPD_TARGET_20M.toLocaleString("en-US")} 以上（現況的 1.3 倍）`,
        check: ({ metrics }) => ({
          ok: metrics.peakDirectionPphpd >= PPHPD_TARGET_20M,
          value: metrics.peakDirectionPphpd.toLocaleString("en-US"),
        }),
      },
    ],
  },
  {
    id: "transit30",
    title: "30m 大眾運輸優先幹道",
    summary: "引入公車或輕軌，同時給行人寬敞的空間。",
    rowWidthM: 30,
    start: caseBefore("boulevard-30m-lrt"),
    rules: [
      fits(30),
      transit,
      {
        label: "有實體分隔的自行車道",
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "bike-lane-protected").length;
          return { ok: count > 0, value: `${count} 條` };
        },
      },
      bothSidewalks(2.5),
      {
        label: "行人服務水準 A 或 B",
        check: ({ metrics }) => ({
          ok: metrics.pedestrianLos === "A" || metrics.pedestrianLos === "B",
          value: `LOS ${metrics.pedestrianLos}`,
        }),
      },
      {
        label: "單向最大運人量超過 10,000",
        check: ({ metrics }) => ({
          ok: metrics.peakDirectionPphpd > 10_000,
          value: metrics.peakDirectionPphpd.toLocaleString("en-US"),
        }),
      },
    ],
  },
  {
    id: "school15",
    title: "15m 林蔭通學路",
    summary: "保留家長接送的臨停空間，同時讓孩子走在樹蔭下。",
    rowWidthM: 15,
    start: caseBefore("road-15m-station"),
    rules: [
      fits(15),
      bothSidewalks(2),
      shade(50),
      {
        label: "至少一側有停車／臨停彎",
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "curb-zone").length;
          return { ok: count > 0, value: `${count} 處` };
        },
      },
      seniorCrossing(12),
      fireAccess,
    ],
  },
  {
    id: "green40",
    title: "40m 透水林蔭大道",
    summary: "在大眾運輸與車道之外，留下雨水與樹蔭的空間。",
    rowWidthM: 40,
    start: caseBefore("boulevard-40m-bus"),
    rules: [
      fits(40),
      transit,
      shade(50),
      {
        label: "透水／綠地占路權 20% 以上",
        check: ({ design }) => {
          const pct = evaluateClimate(design).permeablePct;
          return { ok: pct >= 20, value: `${pct}%` };
        },
      },
      {
        label: "一般車道 4 條以上",
        check: ({ design }) => {
          const count = design.segments.filter((s) => s.kind === "motor-lane").length;
          return { ok: count >= 4, value: `${count} 條` };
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
