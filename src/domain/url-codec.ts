import { CODE_TO_KIND, SEGMENT_CATALOG } from "./catalog";
import { streetDesignSchema, type StreetDesign, type StreetSegment } from "./types";

/**
 * 將街道設計編碼為精簡查詢參數：{ w: "20", s: "sw:2.5,ml:3,..." }
 */
export function encodeStreetParams(design: StreetDesign): { w: string; s: string } {
  const s = design.segments
    .map((seg) => `${SEGMENT_CATALOG[seg.kind].code}:${seg.widthM}`)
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
    const [code, widthStr] = token.split(":");
    if (!code || !widthStr) return null;
    const kind = CODE_TO_KIND[code];
    const widthM = Number(widthStr);
    if (!kind || !Number.isFinite(widthM)) return null;
    segments.push({ id: `u${i + 1}`, kind, widthM });
  }

  const parsed = streetDesignSchema.safeParse({ name, rowWidthM, segments });
  return parsed.success ? parsed.data : null;
}
