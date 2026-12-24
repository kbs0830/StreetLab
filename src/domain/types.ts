import { z } from "zod";

// 正式站的 CSP 不允許 eval；關掉 Zod 的即時編譯，免得每次載入都觸發一次違規紀錄
z.config({ jitless: true });

export const SEGMENT_KINDS = [
  "sidewalk",
  "marked-sidewalk",
  "arcade",
  "buffer",
  "refuge-island",
  "bike-lane-protected",
  "bike-lane-painted",
  "bus-lane",
  "lrt-lane",
  "motor-lane",
  "scooter-lane",
  "left-turn-lane",
  "curb-zone",
  "bus-bay",
] as const;

export const segmentKindSchema = z.enum(SEGMENT_KINDS);
export type SegmentKind = z.infer<typeof segmentKindSchema>;

/** 以斷面圖為準：up 是往畫面裡走（靠右行駛時在右半邊），down 是朝向讀者，bi 是雙向共用 */
const laneDirectionSchema = z.enum(["up", "down", "bi"]);
export type LaneDirection = z.infer<typeof laneDirectionSchema>;

export const streetSegmentSchema = z.object({
  id: z.string().min(1),
  kind: segmentKindSchema,
  widthM: z.number().min(0.5).max(12),
  /** 沒填代表依位置自動判斷（見 direction.ts） */
  direction: laneDirectionSchema.optional(),
});
export type StreetSegment = z.infer<typeof streetSegmentSchema>;

export const streetDesignSchema = z.object({
  name: z.string().min(1).max(80),
  rowWidthM: z.number().min(8).max(40),
  segments: z.array(streetSegmentSchema).min(1).max(24),
});
export type StreetDesign = z.infer<typeof streetDesignSchema>;

export type ModeGroup = "pedestrian" | "bike" | "transit" | "motor";

export type PedestrianLos = "A" | "B" | "C" | "D" | "E" | "F";

/** pass 是「主動告知已達標」，不算警告 */
export type DiagnosticSeverity = "error" | "warn" | "info" | "pass";

/** 診斷只帶代號與數值，文字由 i18n 字典產生 */
type DiagnosticData =
  | { id: "row-overflow"; usedM: number; rowM: number; overM: number }
  | { id: "no-physical-sidewalk" }
  | { id: "narrow-sidewalk"; widthM: number; minM: number }
  | { id: "missing-refuge-island"; thresholdM: number; crossingM: number; seniorS: number }
  | { id: "narrow-refuge-island"; widthM: number; belowCode: boolean }
  | { id: "door-zone"; gapM: number; minM: number }
  | { id: "marked-sidewalk-exposed"; laneM: number }
  | { id: "sidewalk-without-buffer"; widthM: number }
  | { id: "narrow-lane"; kind: SegmentKind; widthM: number; minM: number }
  | { id: "fire-access"; clearM: number; minM: number; tallM: number }
  | { id: "wide-motor-lane"; widthM: number }
  | { id: "missing-curb-zone" }
  | { id: "no-shade"; minPlantingM: number };

export type Diagnostic = DiagnosticData & { severity: DiagnosticSeverity };

export interface CapacityBreakdown {
  pedestrian: number;
  bike: number;
  transit: number;
  motor: number;
  total: number;
}

/** 單側行人空間；沒有任何行人空間時 widthM 為 0 */
export interface SidewalkSide {
  widthM: number;
  physicalWidthM: number;
  /** 扣除兩邊側向淨距後的寬度 */
  effectiveWidthM: number;
  los: PedestrianLos;
}

export interface StreetMetrics {
  rowWidthM: number;
  usedWidthM: number;
  remainingWidthM: number;
  pedestrianWidthM: number;
  physicalSidewalkWidthM: number;
  motorWidthM: number;
  maxConsecutiveMotorLanes: number;
  maxContinuousCrossingM: number;
  crossingTimeAdultS: number;
  crossingTimeSeniorS: number;
  hasRefugeIsland: boolean;
  /** 左右兩側取較差者 */
  pedestrianLos: PedestrianLos;
  sides: { left: SidewalkSide; right: SidewalkSide };
  /** 雙向合計，人／小時 */
  capacityPph: CapacityBreakdown;
  /** 分方向的運人量，人／小時 */
  capacityByDirection: { up: number; down: number };
  /** 兩個方向取較大者，也就是 PPHPD */
  peakDirectionPphpd: number;
  /** 連續且沒有實體阻隔的行車路幅，取最寬的一段 */
  fireClearWidthM: number;
  diagnostics: Diagnostic[];
}
