/**
 * 案例庫：依路寬級距整理的改善前後示意斷面。
 * 地名只代表靈感來源；寬度與配置由本工具設定，不是任何真實街道的實測。
 */
import { STREET_PRESETS } from "./presets";
import type { SegmentKind, StreetDesign } from "./types";

export const SCHEMATIC_LABEL = "示意斷面，非實測";

export const CASE_BANDS = [
  { id: "narrow", minM: 8, maxM: 12 },
  { id: "medium", minM: 15, maxM: 20 },
  { id: "wide", minM: 25, maxM: 40 },
] as const;

export type CaseBandId = (typeof CASE_BANDS)[number]["id"];

export type CaseId =
  | "lane-12m-calming"
  | "lane-12m-arcade"
  | "road-20m-khh"
  | "road-15m-station"
  | "boulevard-30m-lrt"
  | "boulevard-30m-nl"
  | "boulevard-40m-bus"
  | "boulevard-40m-separated";

export interface StreetCase {
  id: CaseId;
  band: CaseBandId;
  /** 必填：目前沒有任何案例附一手實測資料 */
  status: typeof SCHEMATIC_LABEL;
  before: StreetDesign;
  after: StreetDesign;
}

type Lane = readonly [SegmentKind, number];

function design(name: string, rowWidthM: number, lanes: readonly Lane[]): StreetDesign {
  return {
    name: `${name}（${SCHEMATIC_LABEL}）`,
    rowWidthM,
    segments: lanes.map(([kind, widthM], i) => ({ id: `c${i + 1}`, kind, widthM })),
  };
}

/** 左右對稱的斷面；center 是中央分隔 */
function mirrored(half: readonly Lane[], center?: Lane): Lane[] {
  return [...half, ...(center ? [center] : []), ...half.toReversed()];
}

function preset(id: string): StreetDesign {
  const found = STREET_PRESETS.find((p) => p.id === id)!.design;
  return { ...found, name: `${found.name}（${SCHEMATIC_LABEL}）` };
}

export const STREET_CASES: readonly StreetCase[] = [
  {
    id: "lane-12m-calming",
    band: "narrow",
    status: SCHEMATIC_LABEL,
    before: design("12m 鄰里巷弄・改善前", 12, mirrored([["curb-zone", 2], ["motor-lane", 4]])),
    after: design("12m 鄰里巷弄・改善後", 12, [
      ["sidewalk", 2],
      ["buffer", 0.75],
      ["motor-lane", 3.5],
      ["curb-zone", 2],
      ["buffer", 0.75],
      ["sidewalk", 3],
    ]),
  },
  {
    id: "lane-12m-arcade",
    band: "narrow",
    status: SCHEMATIC_LABEL,
    before: design("12m 騎樓街・改善前", 12, [
      ["arcade", 2],
      ["curb-zone", 2],
      ["motor-lane", 4],
      ["curb-zone", 2],
      ["arcade", 2],
    ]),
    after: design(
      "12m 騎樓街・改善後",
      12,
      mirrored([["arcade", 2], ["sidewalk", 1.5], ["buffer", 0.75]], ["motor-lane", 3.5]),
    ),
  },
  {
    id: "road-20m-khh",
    band: "medium",
    status: SCHEMATIC_LABEL,
    before: preset("khh-20m-before"),
    after: preset("khh-20m-after"),
  },
  {
    id: "road-15m-station",
    band: "medium",
    status: SCHEMATIC_LABEL,
    before: design(
      "15m 站前道路・改善前",
      15,
      mirrored([["marked-sidewalk", 1.5], ["curb-zone", 2], ["motor-lane", 4]]),
    ),
    after: design("15m 站前道路・改善後", 15, [
      ["sidewalk", 3.5],
      ["buffer", 1.5],
      ["motor-lane", 3],
      ["motor-lane", 3],
      ["buffer", 1],
      ["sidewalk", 3],
    ]),
  },
  {
    id: "boulevard-30m-lrt",
    band: "wide",
    status: SCHEMATIC_LABEL,
    before: design(
      "30m 幹道・改善前",
      30,
      mirrored(
        [["marked-sidewalk", 2], ["curb-zone", 2], ["scooter-lane", 2.5], ["motor-lane", 3.5], ["motor-lane", 3.5]],
        ["buffer", 3],
      ),
    ),
    after: design(
      "30m 輕軌林蔭道・改善後",
      30,
      mirrored([
        ["sidewalk", 3.5],
        ["buffer", 1.5],
        ["bike-lane-protected", 2],
        ["buffer", 1],
        ["motor-lane", 3.5],
        ["lrt-lane", 3.5],
      ]),
    ),
  },
  {
    id: "boulevard-30m-nl",
    band: "wide",
    status: SCHEMATIC_LABEL,
    before: design(
      "30m 六線道・改善前",
      30,
      mirrored([["sidewalk", 2], ["curb-zone", 2], ["motor-lane", 3.75], ["motor-lane", 3.75], ["motor-lane", 3.5]]),
    ),
    after: design(
      "30m 綠帶主幹道・改善後",
      30,
      mirrored(
        [["sidewalk", 3], ["bike-lane-protected", 2.5], ["buffer", 2], ["motor-lane", 3.25], ["motor-lane", 3]],
        ["buffer", 2.5],
      ),
    ),
  },
  {
    id: "boulevard-40m-bus",
    band: "wide",
    status: SCHEMATIC_LABEL,
    before: design(
      "40m 大道・改善前",
      40,
      mirrored([
        ["sidewalk", 3],
        ["buffer", 1],
        ["scooter-lane", 2.5],
        ["motor-lane", 3.5],
        ["motor-lane", 3.5],
        ["motor-lane", 3.5],
        ["motor-lane", 3],
      ]),
    ),
    after: design(
      "40m 林蔭公車大道・改善後",
      40,
      mirrored(
        [
          ["sidewalk", 4],
          ["buffer", 2],
          ["bike-lane-protected", 2],
          ["buffer", 1.5],
          ["motor-lane", 3],
          ["motor-lane", 3],
          ["bus-lane", 3.25],
        ],
        ["refuge-island", 2.5],
      ),
    ),
  },
  {
    id: "boulevard-40m-separated",
    band: "wide",
    status: SCHEMATIC_LABEL,
    before: design(
      "40m 快慢分隔・改善前",
      40,
      mirrored(
        [
          ["marked-sidewalk", 2],
          ["curb-zone", 2],
          ["scooter-lane", 3],
          ["buffer", 1.5],
          ["motor-lane", 3.5],
          ["motor-lane", 3.5],
          ["bus-lane", 3.5],
        ],
        ["buffer", 2],
      ),
    ),
    after: design(
      "40m 快慢分隔・改善後",
      40,
      mirrored(
        [
          ["sidewalk", 4],
          ["buffer", 2],
          ["bike-lane-protected", 2.5],
          ["buffer", 1.5],
          ["motor-lane", 3],
          ["motor-lane", 3],
          ["bus-lane", 3.25],
        ],
        ["refuge-island", 1.5],
      ),
    ),
  },
];
