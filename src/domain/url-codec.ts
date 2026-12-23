import { CODE_TO_KIND, SEGMENT_CATALOG } from "./catalog";
import {
  streetDesignSchema,
  type LaneDirection,
  type StreetDesign,
  type StreetSegment,
} from "./types";

const DIRECTION_CODES = { up: "u", down: "d", bi: "b" } as const satisfies Record<
  LaneDirection,
  string
>;
const CODE_TO_DIRECTION = new Map<string, LaneDirection>([
  ["u", "up"],
  ["d", "down"],
  ["b", "bi"],
]);

/**
 * 將街道設計編碼為精簡查詢參數：{ w: "20", s: "sw:2.5,ml:3:u,..." }
 * 第三欄是行車方向（u／d／b），沒指定就省略，舊連結因此照樣能讀。
 */
export function encodeStreetParams(design: StreetDesign): { w: string; s: string } {
  const s = design.segments
    .map((seg) => {
      const base = `${SEGMENT_CATALOG[seg.kind].code}:${seg.widthM}`;
      return seg.direction ? `${base}:${DIRECTION_CODES[seg.direction]}` : base;
    })
    .join(",");
  return { w: String(design.rowWidthM), s };
}

/**
 * 解析並以 Zod 驗證查詢參數；若無效則回傳 null（呼叫端退回預設模板）。
 */
export function decodeStreetParams(
  wParam: string | null | undefined,
  sParam: string | null | undefined,
  name = "自訂斷面",
): StreetDesign | null {
  if (!wParam || !sParam) return null;
  const rowWidthM = Number(wParam);
  if (!Number.isFinite(rowWidthM)) return null;

  const parts = sParam.split(",").filter(Boolean);
  if (parts.length === 0) return null;

  const segments: StreetSegment[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const token = parts[i];
    if (!token) return null;
    const [code, widthStr, directionCode, ...extra] = token.split(":");
    if (!code || !widthStr || extra.length > 0) return null;
    const kind = CODE_TO_KIND.get(code);
    const widthM = Number(widthStr);
    if (!kind || !Number.isFinite(widthM)) return null;
    const direction = directionCode === undefined ? undefined : CODE_TO_DIRECTION.get(directionCode);
    if (directionCode !== undefined && (!direction || !SEGMENT_CATALOG[kind].hasDirection)) {
      return null;
    }
    segments.push({ id: `u${i + 1}`, kind, widthM, ...(direction && { direction }) });
  }

  const parsed = streetDesignSchema.safeParse({ name, rowWidthM, segments });
  return parsed.success ? parsed.data : null;
}
