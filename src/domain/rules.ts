type SourceStatus = "已查證" | "次級來源" | "模型假設";

interface RuleReference {
  title: string;
  /** 觸發條件 */
  condition: string;
  basis: string;
  status: SourceStatus;
  url?: string;
}

const DESIGN_STANDARD_URL = "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070156";
const DESIGN_CODE_113_URL =
  "https://gazette2.nat.gov.tw/EG_FileManager/eguploadpub/eg030173/ch02/type2/gov10/num2/images/Eg01.pdf";

/** 每條診斷規則的條件與出處；畫面的說明視窗直接讀這份，須與 docs/MODEL.md §4 一致 */
export const RULES = {
  "row-overflow": {
    title: "斷面超出路權",
    condition: "所有元件加總的寬度大於路權寬度",
    basis: "幾何檢查，不涉及法規",
    status: "模型假設",
  },
  "no-physical-sidewalk": {
    title: "缺乏實體人行道",
    condition: "整條斷面沒有任何實體人行道",
    basis: "本工具自訂",
    status: "模型假設",
  },
  "narrow-sidewalk": {
    title: "人行道淨寬不足",
    condition: "實體人行道小於 1.5 m；路權 12 m 以下為小於 1.2 m",
    basis: "《市區道路及附屬工程設計標準》第 16 條第 1 款",
    status: "已查證",
    url: DESIGN_STANDARD_URL,
  },
  "missing-refuge-island": {
    title: "穿越距離長但沒有庇護島",
    condition: "單次連續穿越 15 m 以上（宜設）或 25 m 以上（應設）且沒有庇護島",
    basis: "《市區道路及附屬工程設計規範》15.2.5",
    status: "已查證",
    url: DESIGN_CODE_113_URL,
  },
  "narrow-refuge-island": {
    title: "庇護島寬度",
    condition: "小於 1.5 m 警告；1.5 m 以上但不到 1.8 m 只提建議",
    basis: "1.5 m 出自《市區道路及附屬工程設計規範》15.2.5；1.8 m 為模型假設",
    status: "已查證",
    url: DESIGN_CODE_113_URL,
  },
  "door-zone": {
    title: "開門區衝突",
    condition: "自行車道與停車／臨停帶之間的緩衝不到 0.75 m",
    basis:
      "車門打開約 0.76 m（30 吋），FHWA-HRT-10-041 第 2 章轉述舊金山的研究。FHWA 2015 年的實體自行車道指引要求更寬，停車側緩衝至少 0.91 m（3 呎）",
    status: "次級來源",
    url: "https://rosap.ntl.bts.gov/view/dot/37759/dot_37759_DS1.pdf",
  },
  "marked-sidewalk-exposed": {
    title: "標線型人行道緊鄰寬車道",
    condition: "標線型人行道旁直接是 3.25 m 以上的一般車道",
    basis: "本工具自訂",
    status: "模型假設",
  },
  "sidewalk-without-buffer": {
    title: "窄人行道旁沒有設施帶",
    condition: "實體人行道小於 2.0 m 且左右都沒有設施帶",
    basis:
      "《市區道路及附屬工程設計標準》第 16 條要求的是扣除設施後的淨寬；2.0 m 門檻為本工具自訂",
    status: "模型假設",
    url: DESIGN_STANDARD_URL,
  },
  "narrow-lane": {
    title: "車道寬度不足",
    condition:
      "一般車道小於 2.8 m、公車專用道小於 3.0 m、機車道小於 1.5 m、左轉專用道小於 2.7 m、公車停靠彎小於 3.0 m、輕軌小於 3.2 m",
    basis:
      "《市區道路及附屬工程設計標準》第 11、13 條；停靠彎為《市區道路及附屬工程設計規範》10.1.1；輕軌 3.2 m 為模型假設",
    status: "已查證",
    url: DESIGN_STANDARD_URL,
  },
  "fire-access": {
    title: "消防車通行淨寬",
    condition: "連續且沒有實體阻隔的行車路幅小於 3.5 m 警告，達到就顯示通過",
    basis:
      "《劃設消防車輛救災活動空間指導原則》第 1 點（102 年修正）：供救助 5 層以下建築物的道路淨寬 3.5 m 以上、6 層以上 4 m 以上，淨高都是 4.5 m 以上。哪些元件算「沒有阻隔」是本工具的判斷",
    status: "已查證",
    url: "https://www.mvdis.gov.tw/webMvdisLaw/LawContent.aspx?LawID=I0034002",
  },
  "wide-motor-lane": {
    title: "車道過寬",
    condition: "一般車道 3.5 m 以上",
    basis: "台灣條文沒有這個門檻，本工具自訂",
    status: "模型假設",
  },
  "missing-curb-zone": {
    title: "缺少臨停／卸貨空間",
    condition: "路權 20 m 以上、機動車道 3 條以上，且沒有停車／臨停帶",
    basis: "本工具自訂",
    status: "模型假設",
  },
  "no-shade": {
    title: "人行空間缺乏遮蔭",
    condition: "有行人空間，但沒有騎樓，也沒有寬 0.75 m 以上的設施帶或庇護島",
    basis: "本工具自訂的舒適度提醒，模型假設（未查證）",
    status: "模型假設",
  },
} as const satisfies Record<string, RuleReference>;

export type RuleId = keyof typeof RULES;

/** 給列表用；as const 的個別型別沒有 url 時無法直接取值 */
export const RULE_LIST: readonly ({ id: RuleId } & RuleReference)[] = (
  Object.keys(RULES) as RuleId[]
).map((id) => ({ id, ...RULES[id] }));
