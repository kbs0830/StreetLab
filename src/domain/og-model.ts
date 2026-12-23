import { STREET_PRESETS } from "./presets";
import { decodeStreetParams, encodeStreetParams } from "./url-codec";
import type { StreetDesign } from "./types";

/** 24 個元件約 240 字元；超過這個長度直接拒收 */
const MAX_S_LENGTH = 600;
const MAX_LATIN_NAME = 48;

interface OgDesign {
  design: StreetDesign;
  /** OG 圖只用內建拉丁字型；含中文等其他字元的名稱不畫（避免執行時向第三方抓字型） */
  latinName: string | null;
  /** 正規化後的 /og 查詢字串 */
  query: string;
}

/** 解析分享連結參數（一律視為不可信），無效回 null */
export function parseOgDesign(
  w: unknown,
  s: unknown,
  name: unknown,
  preset?: unknown,
): OgDesign | null {
  let rawName = typeof name === "string" ? name.slice(0, 80) : "";
  let design =
    typeof w === "string" && typeof s === "string" && s.length <= MAX_S_LENGTH
      ? decodeStreetParams(w, s, rawName || "自訂斷面")
      : null;
  if (!design) {
    // 深層連結只給 preset=<模板 id> 時，與畫面顯示同一個模板
    const found = STREET_PRESETS.find((p) => p.id === preset);
    if (!found) return null;
    rawName = rawName.trim() || found.design.name;
    design = { ...found.design, name: rawName };
  }

  const trimmed = rawName.trim();
  const latinName = /^[\x20-\x7E]+$/.test(trimmed)
    ? trimmed.length > MAX_LATIN_NAME
      ? `${trimmed.slice(0, MAX_LATIN_NAME)}...`
      : trimmed
    : null;

  const query = new URLSearchParams(encodeStreetParams(design));
  if (rawName) query.set("name", rawName);
  return { design, latinName, query: query.toString() };
}
