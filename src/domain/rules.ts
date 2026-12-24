type SourceStatus = "verified" | "secondary" | "assumption";

interface RuleReference {
  status: SourceStatus;
  url?: string;
}

const DESIGN_STANDARD_URL = "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070156";
const DESIGN_CODE_113_URL =
  "https://gazette2.nat.gov.tw/EG_FileManager/eguploadpub/eg030173/ch02/type2/gov10/num2/images/Eg01.pdf";

/** 每條診斷規則的出處狀態與連結；條件與依據的文字在 i18n 字典，須與 docs/MODEL.md §4 一致 */
export const RULES = {
  "row-overflow": { status: "assumption" },
  "no-physical-sidewalk": { status: "assumption" },
  "narrow-sidewalk": { status: "verified", url: DESIGN_STANDARD_URL },
  "missing-refuge-island": { status: "verified", url: DESIGN_CODE_113_URL },
  "narrow-refuge-island": { status: "verified", url: DESIGN_CODE_113_URL },
  "door-zone": { status: "secondary", url: "https://rosap.ntl.bts.gov/view/dot/37759/dot_37759_DS1.pdf" },
  "marked-sidewalk-exposed": { status: "assumption" },
  "sidewalk-without-buffer": { status: "assumption", url: DESIGN_STANDARD_URL },
  "narrow-lane": { status: "verified", url: DESIGN_STANDARD_URL },
  "fire-access": { status: "verified", url: "https://www.mvdis.gov.tw/webMvdisLaw/LawContent.aspx?LawID=I0034002" },
  "wide-motor-lane": { status: "assumption" },
  "missing-curb-zone": { status: "assumption" },
  "no-shade": { status: "assumption" },
} as const satisfies Record<string, RuleReference>;

export type RuleId = keyof typeof RULES;

/** 給列表用；as const 的個別型別沒有 url 時無法直接取值 */
export const RULE_LIST: readonly ({ id: RuleId } & RuleReference)[] = (
  Object.keys(RULES) as RuleId[]
).map((id) => ({ id, ...RULES[id] }));
