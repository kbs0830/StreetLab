import { z } from "zod";

export const CURB_RADII_M = [3, 5, 8, 12] as const;
export const VEHICLE_IDS = ["car", "bus", "truck"] as const;
export const SHAPES = ["cross", "t"] as const;

export type VehicleId = (typeof VEHICLE_IDS)[number];
export type JunctionShape = (typeof SHAPES)[number];

export interface JunctionSettings {
  radiusM: number;
  setbackM: number;
  extensionM: number;
  shape: JunctionShape;
  vehicle: VehicleId;
  lpiS: number;
  showBlindSpot: boolean;
}

export const DEFAULT_JUNCTION: JunctionSettings = {
  radiusM: 5,
  setbackM: 3,
  extensionM: 0,
  shape: "cross",
  vehicle: "car",
  lpiS: 5,
  showBlindSpot: false,
};

export const SETBACK_RANGE = { min: 0, max: 5, step: 0.5 } as const;
export const EXTENSION_RANGE = { min: 0, max: 3, step: 0.25 } as const;
export const LPI_RANGE = { min: 3, max: 7, step: 1 } as const;

function numberIn({ min, max, step }: { min: number; max: number; step: number }) {
  return z
    .string()
    .regex(/^\d{1,2}(\.\d{1,2})?$/)
    .transform(Number)
    .pipe(z.number().min(min).max(max).multipleOf(step));
}

const fields = {
  jr: z
    .enum(["3", "5", "8", "12"])
    .transform(Number),
  js: numberIn(SETBACK_RANGE),
  je: numberIn(EXTENSION_RANGE),
  jt: z.enum(SHAPES),
  jv: z.enum(VEHICLE_IDS),
  jl: numberIn(LPI_RANGE),
  jb: z.literal("1").transform(() => true),
} as const;

export const JUNCTION_PARAM_KEYS = ["jr", "js", "je", "jt", "jv", "jl", "jb"] as const;
export type JunctionParamKey = (typeof JUNCTION_PARAM_KEYS)[number];
export type JunctionQuery = Record<JunctionParamKey, string | null>;

const SETTING_OF = {
  jr: "radiusM",
  js: "setbackM",
  je: "extensionM",
  jt: "shape",
  jv: "vehicle",
  jl: "lpiS",
  jb: "showBlindSpot",
} as const satisfies Record<JunctionParamKey, keyof JunctionSettings>;

/** 不認得或超出範圍的值各自退回預設，不影響其他參數 */
export function parseJunctionQuery(query: JunctionQuery): JunctionSettings {
  const settings: Record<string, unknown> = { ...DEFAULT_JUNCTION };
  for (const key of JUNCTION_PARAM_KEYS) {
    const parsed = fields[key].safeParse(query[key]);
    if (parsed.success) settings[SETTING_OF[key]] = parsed.data;
  }
  return settings as unknown as JunctionSettings;
}

/** 預設值不寫進網址 */
export function encodeJunctionQuery(settings: JunctionSettings): JunctionQuery {
  const query = {} as JunctionQuery;
  for (const key of JUNCTION_PARAM_KEYS) {
    const value = settings[SETTING_OF[key]];
    query[key] =
      value === DEFAULT_JUNCTION[SETTING_OF[key]]
        ? null
        : typeof value === "boolean"
          ? "1"
          : String(value);
  }
  return query;
}
