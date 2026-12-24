/**
 * 案例庫：依路寬級距整理的改善前後示意斷面。
 * 地名只代表靈感來源；寬度與配置由本工具設定，不是任何真實街道的實測。
 */
import { STREET_PRESETS } from "./presets";
import type { SegmentKind, StreetDesign } from "./types";

export const SCHEMATIC_LABEL = "示意斷面，非實測";

export const CASE_BANDS = [
  { id: "narrow", label: "8–12 m 巷弄", minM: 8, maxM: 12 },
  { id: "medium", label: "15–20 m 次要幹道", minM: 15, maxM: 20 },
  { id: "wide", label: "25–40 m 主要幹道", minM: 25, maxM: 40 },
] as const;

export type CaseBandId = (typeof CASE_BANDS)[number]["id"];

export interface StreetCase {
  id: string;
  title: string;
  band: CaseBandId;
  /** 必填：目前沒有任何案例附一手實測資料 */
  status: typeof SCHEMATIC_LABEL;
  summary: string;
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
    title: "12m 鄰里巷弄（靈感：台北鄰里交通環境改善）",
    band: "narrow",
    status: SCHEMATIC_LABEL,
    summary: "改善前雙側停車、沒有人行空間；改善後改為單車道與單側停車，兩側設實體人行道。",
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
    title: "12m 老城區騎樓街（靈感：台南舊市區）",
    band: "narrow",
    status: SCHEMATIC_LABEL,
    summary: "改善前騎樓外停滿車；改善後收窄行車空間，作為慢行共享街的近似表示。",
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
    title: "20m 四線道改善（靈感：高雄一般道路）",
    band: "medium",
    status: SCHEMATIC_LABEL,
    summary: "與快速模板相同的兩組斷面：四線道改為雙向各一車道、庇護島、實體人行道與自行車道。",
    before: preset("khh-20m-before"),
    after: preset("khh-20m-after"),
  },
  {
    id: "road-15m-station",
    title: "15m 站前通學步道（靈感：日本站前道路）",
    band: "medium",
    status: SCHEMATIC_LABEL,
    summary: "改善後以設施帶分隔人車（代表護欄或植栽），車道收窄為 3.0 m。",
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
    title: "30m 輕軌林蔭道（靈感：高雄大順路）",
    band: "wide",
    status: SCHEMATIC_LABEL,
    summary: "改善後中央為雙線輕軌，兩側各一車道、實體自行車道與植栽帶。",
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
    title: "30m 主幹道與獨立自行車道（靈感：荷蘭街道）",
    band: "wide",
    status: SCHEMATIC_LABEL,
    summary: "改善前雙向各三車道；改善後為雙向各二車道、雙側自行車道與中央綠帶。未依 CROW 手冊查證。",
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
    title: "40m 林蔭大道與公車專用道（靈感：台北仁愛路）",
    band: "wide",
    status: SCHEMATIC_LABEL,
    summary: "改善後兩側設植栽帶與自行車道，中央雙向公車專用道以庇護島分隔。",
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
    title: "40m 快慢分隔幹道（靈感：台中台灣大道）",
    band: "wide",
    status: SCHEMATIC_LABEL,
    summary: "改善前機慢車集中在外側；改善後把外側改為人行道、植栽帶與實體自行車道。",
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
