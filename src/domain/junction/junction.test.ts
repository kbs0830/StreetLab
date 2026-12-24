import { describe, expect, it } from "vitest";
import { evaluateStreet } from "../metrics";
import { STREET_PRESETS } from "../presets";
import type { SegmentKind, StreetDesign } from "../types";
import { analyzeTurn } from "./analysis";
import {
  CROSSWALK_WIDTH_M,
  crossingAt,
  curbRecessM,
  deriveApproach,
  makeCorner,
  onSidewalk,
  turningOffsetM,
  type Corner,
} from "./geometry";
import {
  CURB_RADII_M,
  DEFAULT_JUNCTION,
  encodeJunctionQuery,
  parseJunctionQuery,
  type JunctionQuery,
} from "./params";
import { turningSpeedKmh } from "./speed";
import {
  DESIGN_VEHICLES,
  followPath,
  minPathRadiusM,
  steadyOffTrackingM,
  type FrontPath,
} from "./vehicle";

function design(...parts: [SegmentKind, number][]): StreetDesign {
  return {
    name: "t",
    rowWidthM: 20,
    segments: parts.map(([kind, widthM], i) => ({ id: `s${i}`, kind, widthM })),
  };
}

const PARKED = design(
  ["sidewalk", 3],
  ["curb-zone", 2],
  ["motor-lane", 3],
  ["motor-lane", 3],
  ["curb-zone", 2],
  ["sidewalk", 3],
);
const approachOf = (d: StreetDesign) => deriveApproach(d)!;
const flat: Corner = { radiusM: 0, setbackM: 0, leftExtM: 0, rightExtM: 0 };

describe("穿越距離", () => {
  const cases: StreetDesign[] = [
    ...STREET_PRESETS.map((p) => p.design),
    PARKED,
    design(["sidewalk", 2], ["marked-sidewalk", 1.5], ["motor-lane", 3], ["sidewalk", 2]),
    design(["motor-lane", 3], ["refuge-island", 2], ["motor-lane", 3.5]),
    design(["sidewalk", 2], ["refuge-island", 2], ["motor-lane", 3], ["arcade", 2]),
    design(["marked-sidewalk", 1.5], ["motor-lane", 3], ["marked-sidewalk", 1.5]),
  ];

  it.each(cases.map((d) => [d.name, d] as const))(
    "半徑 0、不退縮時與斷面的單次最大穿越距離一致：%s",
    (_, d) => {
      expect(crossingAt(approachOf(d), flat).longestM).toBe(
        evaluateStreet(d).maxContinuousCrossingM,
      );
    },
  );

  it("全是行人空間時沒有路口", () => {
    expect(deriveApproach(design(["sidewalk", 4]))).toBeNull();
  });

  const approach = approachOf(PARKED);
  const distance = (radiusM: number, setbackM: number, extensionM = 0) =>
    crossingAt(approach, makeCorner(approach, { radiusM, setbackM, extensionM })).totalM;

  it("半徑越大越長、退縮越多越短，退到圓弧外就等於路寬", () => {
    const byRadius = CURB_RADII_M.map((r) => distance(r, 0));
    expect(byRadius).toEqual(byRadius.toSorted((a, b) => a - b));
    expect(distance(12, 0)).toBeGreaterThan(distance(12, 3));
    expect(distance(3, 2)).toBe(approach.widthM);
    // 中心線在 t = 1.5 m、R = 3 m 時，每側緣石退 3 − √(9 − 2.25)
    expect(distance(3, 0)).toBeCloseTo(approach.widthM + 2 * (3 - Math.sqrt(6.75)), 2);
  });

  it("外推扣掉兩側外推量，且不超過停車帶寬度", () => {
    expect(distance(3, 5, 1.5)).toBeCloseTo(approach.widthM - 3, 2);
    expect(distance(3, 5, 3)).toBeCloseTo(approach.widthM - 4, 2);
  });

  it("最外側是車道時沒有外推空間", () => {
    const d = design(["sidewalk", 3], ["motor-lane", 3], ["sidewalk", 3]);
    expect(makeCorner(approachOf(d), { radiusM: 5, setbackM: 3, extensionM: 2 }).rightExtM).toBe(0);
  });

  it("圓弧退縮量的端點", () => {
    expect(curbRecessM(8, 0)).toBe(8);
    expect(curbRecessM(8, 8)).toBe(0);
    expect(curbRecessM(0, 0)).toBe(0);
  });

  it("轉角人行道的內外判定", () => {
    const corner = { ...flat, radiusM: 5 };
    expect(onSidewalk(corner, -0.5, -0.5)).toBe(false);
    expect(onSidewalk(corner, -4, -4)).toBe(true);
    expect(onSidewalk(flat, -0.1, -0.1)).toBe(true);
    expect(onSidewalk(flat, 0.1, -3)).toBe(false);
  });
});

describe("右轉車道", () => {
  it("取往路口方向最靠右的車道中心", () => {
    expect(turningOffsetM(approachOf(PARKED), "car")).toBe(3.5);
  });
  it("公車優先走公車道", () => {
    const d = design(["motor-lane", 3], ["motor-lane", 3], ["bus-lane", 3.5]);
    expect(turningOffsetM(approachOf(d), "bus")).toBeCloseTo(1.75);
  });
  it("沒有汽車道時回 null", () => {
    expect(turningOffsetM(approachOf(design(["bike-lane-painted", 2])), "car")).toBeNull();
  });
});

/** 半徑 R 的圓周 */
const circle = (radius: number, turns: number): FrontPath => ({
  lengthM: 2 * Math.PI * radius * turns,
  at: (s) => ({
    u: radius * Math.cos(s / radius),
    v: radius * Math.sin(s / radius),
    direction: s / radius + Math.PI / 2,
  }),
});

const endOfQuarter = (step: number) => followPath(circle(12, 0.25), 7.6, step).at(-1)!.rear;

describe("牽引曲線", () => {
  it.each([
    [8, 3.3],
    [12, 7.6],
    [20, 6],
  ])("R=%d、L=%d 收斂到穩態內輪差 R − √(R² − L²)", (radius, wheelbase) => {
    const last = followPath(circle(radius, 3), wheelbase).at(-1)!;
    expect(radius - Math.hypot(last.rear.u, last.rear.v)).toBeCloseTo(
      steadyOffTrackingM(radius, wheelbase),
      4,
    );
  });

  it("步長減半，結果差距在 1 mm 以內", () => {
    const coarse = endOfQuarter(0.2);
    const fine = endOfQuarter(0.1);
    expect(Math.hypot(coarse.u - fine.u, coarse.v - fine.v)).toBeLessThan(0.001);
  });

  // 設計規範圖 1.1–1.3 標註的右後輪最小半徑
  it.each([
    ["car", 4.94],
    ["bus", 8.09],
    ["truck", 9.04],
  ] as const)("%s 的穩態右後輪半徑對得上設計規範的圖", (id, expected) => {
    const spec = DESIGN_VEHICLES[id];
    const front = minPathRadiusM(spec);
    const inner = front - steadyOffTrackingM(front, spec.wheelbaseM) - spec.trackM / 2;
    expect(Math.abs(inner - expected)).toBeLessThan(0.06);
  });
});

describe("掃掠分析", () => {
  const approach = approachOf(PARKED);
  const run = (vehicle: "car" | "bus", radiusM: number, setbackM: number) =>
    analyzeTurn(
      approach,
      makeCorner(approach, { radiusM, setbackM, extensionM: 0 }),
      3.5,
      DESIGN_VEHICLES[vehicle],
    );

  it("退縮夠遠時，行穿線上的重疊接近車寬 × 線寬", () => {
    const result = run("car", 3, 5);
    expect(result.crosswalkAreaM2).toBeGreaterThan(2.1 * CROSSWALK_WIDTH_M - 0.5);
    expect(result.crosswalkAreaM2).toBeLessThan(2.1 * CROSSWALK_WIDTH_M + 2);
    expect(result.curbAreaM2).toBe(0);
    // 退得越遠，車頭到行穿線時車身轉得越正
    expect(result.arrival!.turnedDeg).toBeGreaterThan(run("car", 3, 0).arrival!.turnedDeg);
  });

  it("大客車的內輪差大於小客車", () => {
    expect(run("bus", 5, 3).offTrackingM).toBeGreaterThan(run("car", 5, 3).offTrackingM + 1);
  });

  it("半徑小時大客車受最小轉向半徑限制", () => {
    expect(run("bus", 3, 3).limitedByVehicle).toBe(true);
  });
});

describe("轉彎速率", () => {
  it("與來源表格一致：100 ft 約 20 mph", () => {
    expect(turningSpeedKmh(100 * 0.3048) / 1.609344).toBeCloseTo(20.4, 0);
  });
  it("半徑越大越快", () => {
    expect(turningSpeedKmh(15)).toBeGreaterThan(turningSpeedKmh(8));
  });
});

describe("路口網址參數", () => {
  const empty: JunctionQuery = {
    jr: null,
    js: null,
    je: null,
    jt: null,
    jv: null,
    jl: null,
    jb: null,
  };

  it("預設值不寫進網址", () => {
    expect(encodeJunctionQuery(DEFAULT_JUNCTION)).toEqual(empty);
  });

  it("來回一致", () => {
    const settings = {
      radiusM: 12,
      setbackM: 0,
      extensionM: 1.75,
      shape: "t",
      vehicle: "bus",
      lpiS: 7,
      showBlindSpot: true,
    } as const;
    expect(parseJunctionQuery(encodeJunctionQuery(settings))).toEqual(settings);
  });

  it.each([
    { jr: "4" },
    { js: "5.5" },
    { js: "-1" },
    { je: "0.3" },
    { jt: "constructor" },
    { jv: "toString" },
    { jl: "2" },
    { jb: "yes" },
    { js: "" },
    { jr: "1e1" },
  ])("不認得或超出範圍退回預設：%o", (bad) => {
    expect(parseJunctionQuery({ ...empty, ...bad })).toEqual(DEFAULT_JUNCTION);
  });
});
