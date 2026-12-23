import type { StreetDesign } from "./types";

export interface StreetPreset {
  id: string;
  label: string;
  region: "TW" | "JP" | "NL";
  summary: string;
  design: StreetDesign;
}

export const STREET_PRESETS: readonly StreetPreset[] = [
  {
    id: "khh-20m-before",
    label: "高雄 20m 現況（車本型）",
    region: "TW",
    summary: "典型 20m 四線道：標線型人行道＋寬車道＋無中央庇護島，最外側常被違停佔用。",
    design: {
      name: "高雄 20m 現況（車本型）",
      rowWidthM: 20,
      segments: [
        { id: "s1", kind: "marked-sidewalk", widthM: 1.5 },
        { id: "s2", kind: "curb-zone", widthM: 2.0 },
        { id: "s3", kind: "motor-lane", widthM: 3.5 },
        { id: "s4", kind: "motor-lane", widthM: 3.0 },
        { id: "s5", kind: "motor-lane", widthM: 3.0 },
        { id: "s6", kind: "motor-lane", widthM: 3.5 },
        { id: "s7", kind: "curb-zone", widthM: 2.0 },
        { id: "s8", kind: "marked-sidewalk", widthM: 1.5 },
      ],
    },
  },
  {
    id: "khh-20m-after",
    label: "高雄 20m 人本改善版",
    region: "TW",
    summary: "車道瘦身至 3.0m、改為雙向二車道＋中央庇護島＋實體人行道與保護型自行車道＋避車彎。",
    design: {
      name: "高雄 20m 人本改善版",
      rowWidthM: 20,
      segments: [
        { id: "s1", kind: "sidewalk", widthM: 2.5 },
        { id: "s2", kind: "bike-lane-protected", widthM: 1.5 },
        { id: "s3", kind: "buffer", widthM: 0.75 },
        { id: "s4", kind: "curb-zone", widthM: 2.0 },
        { id: "s5", kind: "motor-lane", widthM: 3.0 },
        { id: "s6", kind: "refuge-island", widthM: 2.0 },
        { id: "s7", kind: "motor-lane", widthM: 3.0 },
        { id: "s8", kind: "bike-lane-protected", widthM: 1.5 },
        { id: "s9", kind: "buffer", widthM: 0.75 },
        { id: "s10", kind: "sidewalk", widthM: 3.0 },
      ],
    },
  },
  {
    id: "tw-15m-school",
    label: "台灣 15m 學區通學路",
    region: "TW",
    summary: "15m 次要道路透過車道瘦身（3.0m）換出雙側 2.25m 實體人行道與設施帶，保留一側家長接送臨停彎。",
    design: {
      name: "台灣 15m 學區通學路",
      rowWidthM: 15,
      segments: [
        { id: "s1", kind: "sidewalk", widthM: 2.25 },
        { id: "s2", kind: "buffer", widthM: 0.75 },
        { id: "s3", kind: "curb-zone", widthM: 2.0 },
        { id: "s4", kind: "motor-lane", widthM: 3.0 },
        { id: "s5", kind: "motor-lane", widthM: 3.0 },
        { id: "s6", kind: "buffer", widthM: 1.0 },
        { id: "s7", kind: "sidewalk", widthM: 3.0 },
      ],
    },
  },
  {
    id: "khh-30m-lrt",
    label: "高雄 30m 輕軌人本幹道",
    region: "TW",
    summary: "模擬大順路／中華路級距 30m 幹道：中央雙線輕軌專用路權＋雙向車道＋寬實體人行道與設施帶。",
    design: {
      name: "高雄 30m 輕軌人本幹道",
      rowWidthM: 30,
      segments: [
        { id: "s1", kind: "sidewalk", widthM: 3.0 },
        { id: "s2", kind: "buffer", widthM: 1.0 },
        { id: "s3", kind: "curb-zone", widthM: 2.0 },
        { id: "s4", kind: "motor-lane", widthM: 3.0 },
        { id: "s5", kind: "motor-lane", widthM: 3.0 },
        { id: "s6", kind: "lrt-lane", widthM: 3.5 },
        { id: "s7", kind: "lrt-lane", widthM: 3.5 },
        { id: "s8", kind: "motor-lane", widthM: 3.0 },
        { id: "s9", kind: "motor-lane", widthM: 3.0 },
        { id: "s10", kind: "buffer", widthM: 1.5 },
        { id: "s11", kind: "sidewalk", widthM: 3.5 },
      ],
    },
  },
  {
    id: "jp-fukuoka-20m",
    label: "日本福岡 20m 都市街道（對照組）",
    region: "JP",
    summary: "參考日本都市街道常見配置：雙側寬實體人行道＋植栽設施帶＋緊湊 3.0m 車道＋公車優先空間（簡化對照；人行道 3.0 m 高於日本《道路構造令》第 11 條的一般下限 2.0 m，但不到行人多路段的 3.5 m）。",
    design: {
      name: "日本福岡 20m 都市街道",
      rowWidthM: 20,
      segments: [
        { id: "s1", kind: "sidewalk", widthM: 3.0 },
        { id: "s2", kind: "buffer", widthM: 1.0 },
        { id: "s3", kind: "bus-lane", widthM: 3.0 },
        { id: "s4", kind: "motor-lane", widthM: 3.0 },
        { id: "s5", kind: "motor-lane", widthM: 3.0 },
        { id: "s6", kind: "bus-lane", widthM: 3.0 },
        { id: "s7", kind: "buffer", widthM: 1.0 },
        { id: "s8", kind: "sidewalk", widthM: 3.0 },
      ],
    },
  },
  {
    id: "nl-crow-20m",
    label: "荷蘭 20m 保護型街道（對照組）",
    region: "NL",
    summary: "荷蘭常見的保護型自行車道配置：雙側 2.0m 獨立保護型自行車道＋寬人行道＋植栽緩衝＋雙向單車道與庇護島（簡化對照，未依 CROW 手冊查證）。",
    design: {
      name: "荷蘭 20m 保護型街道",
      rowWidthM: 20,
      segments: [
        { id: "s1", kind: "sidewalk", widthM: 2.5 },
        { id: "s2", kind: "bike-lane-protected", widthM: 2.0 },
        { id: "s3", kind: "buffer", widthM: 1.5 },
        { id: "s4", kind: "motor-lane", widthM: 3.0 },
        { id: "s5", kind: "refuge-island", widthM: 2.0 },
        { id: "s6", kind: "motor-lane", widthM: 3.0 },
        { id: "s7", kind: "buffer", widthM: 1.5 },
        { id: "s8", kind: "bike-lane-protected", widthM: 2.0 },
        { id: "s9", kind: "sidewalk", widthM: 2.5 },
      ],
    },
  },
];

export const DEFAULT_PRESET = STREET_PRESETS[0]!;
