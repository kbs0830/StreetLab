import { STREET_PRESETS } from "./presets";
import type { StreetDesign } from "./types";
import { decodeStreetParams } from "./url-codec";

export const CUSTOM_BASELINE_ID = "custom";

interface BaselineParams {
  cmp: string | null;
  bw: string | null;
  bs: string | null;
  bn: string | null;
}

interface Baseline {
  enabled: boolean;
  /** 預設模板 id，或 CUSTOM_BASELINE_ID */
  id: string;
  design: StreetDesign;
  /** 網址裡的 bw／bs 有效時可選的自訂基準 */
  custom: StreetDesign | null;
  /** 網址指定的自訂基準無效，或模板 id 不存在 */
  invalid: boolean;
}

/**
 * 由網址參數決定對照基準：`cmp=<模板 id>` 用模板；`cmp=custom`（或只給 bw／bs）用自訂斷面；
 * 無效時退回第一個模板。
 */
export function resolveBaseline({ cmp, bw, bs, bn }: BaselineParams): Baseline {
  const hasCustomParams = bw !== null || bs !== null;
  const name = bn?.trim().slice(0, 80) || "自訂基準";
  const custom = decodeStreetParams(bw, bs, name);
  const enabled = Boolean(cmp) || hasCustomParams;
  const chosen = STREET_PRESETS.find((p) => p.id === cmp);
  const unknownId = Boolean(cmp) && cmp !== CUSTOM_BASELINE_ID && !chosen;
  const invalid = ((hasCustomParams || cmp === CUSTOM_BASELINE_ID) && !custom) || unknownId;

  if (custom && (!cmp || cmp === CUSTOM_BASELINE_ID)) {
    return { enabled, id: CUSTOM_BASELINE_ID, design: custom, custom, invalid };
  }
  const preset = chosen ?? STREET_PRESETS[0]!;
  return { enabled, id: preset.id, design: preset.design, custom, invalid };
}
