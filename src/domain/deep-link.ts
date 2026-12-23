import { CUSTOM_BASELINE_ID } from "./baseline";
import { DEFAULT_PRESET, STREET_PRESETS } from "./presets";
import type { StreetDesign } from "./types";
import { decodeStreetParams, encodeStreetParams } from "./url-codec";

interface DesignParams {
  w: string | null;
  s: string | null;
  preset: string | null;
  name: string | null;
}

interface ResolvedDesign {
  design: StreetDesign;
  /** w／s 有給但無法解析 */
  invalidQuery: boolean;
  /** 用到了 preset，但沒有這個模板 id */
  unknownPreset: boolean;
}

/**
 * 由網址參數決定目前的斷面：明確的 w／s 優先，其次 preset=<模板 id>，最後是預設模板。
 */
export function resolveDesign({ w, s, preset, name }: DesignParams): ResolvedDesign {
  const decoded = decodeStreetParams(w, s, name ?? "自訂斷面");
  const invalidQuery = Boolean((w || s) && !decoded);
  if (decoded) return { design: decoded, invalidQuery, unknownPreset: false };

  const found = preset ? STREET_PRESETS.find((p) => p.id === preset) : undefined;
  const design = found
    ? { ...found.design, name: name?.trim().slice(0, 80) || found.design.name }
    : DEFAULT_PRESET.design;
  return { design, invalidQuery, unknownPreset: Boolean(preset) && !found };
}

/**
 * 可以還原目前畫面的查詢字串（分享、QR Code、嵌入頁開啟編輯器）。
 * baseline 為 null 代表沒有開啟對照。
 */
export function buildShareQuery(
  design: StreetDesign,
  baseline: { id: string; design: StreetDesign } | null,
): string {
  const query = new URLSearchParams({ ...encodeStreetParams(design), name: design.name });
  if (baseline) {
    query.set("cmp", baseline.id);
    if (baseline.id === CUSTOM_BASELINE_ID) {
      const { w, s } = encodeStreetParams(baseline.design);
      query.set("bw", w);
      query.set("bs", s);
      query.set("bn", baseline.design.name);
    }
  }
  return query.toString();
}
