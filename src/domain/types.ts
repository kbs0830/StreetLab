import { z } from "zod";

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
  "curb-zone",
] as const;

export const segmentKindSchema = z.enum(SEGMENT_KINDS);
export type SegmentKind = z.infer<typeof segmentKindSchema>;

export const streetSegmentSchema = z.object({
  id: z.string().min(1),
  kind: segmentKindSchema,
  widthM: z.number().min(0.5).max(12),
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

export type DiagnosticSeverity = "error" | "warn" | "info";

export interface ComplianceDiagnostic {
  id: string;
  severity: DiagnosticSeverity;
  title: string;
  detail: string;
}

export interface CapacityBreakdown {
  pedestrian: number;
  bike: number;
  transit: number;
  motor: number;
  total: number;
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
  pedestrianLos: PedestrianLos;
  capacityPphpd: CapacityBreakdown;
  diagnostics: ComplianceDiagnostic[];
}
