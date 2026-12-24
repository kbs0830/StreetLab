import type { StreetDesign } from "./types";

export type PresetId =
  | "khh-20m-before"
  | "khh-20m-after"
  | "tw-15m-school"
  | "khh-30m-lrt"
  | "jp-fukuoka-20m"
  | "nl-crow-20m";

export interface StreetPreset {
  id: PresetId;
  region: "TW" | "JP" | "NL";
  design: StreetDesign;
}

export const STREET_PRESETS: readonly StreetPreset[] = [
  {
    id: "khh-20m-before",
    region: "TW",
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
    region: "TW",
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
    region: "TW",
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
    region: "TW",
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
    region: "JP",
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
    region: "NL",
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
