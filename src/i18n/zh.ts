/**
 * 繁體中文字典，也是型別的來源：en／ja 少一個鍵就是型別錯誤。
 * 用到哪個語系才匯入哪個檔案。
 */
import type { CaseBandId, CaseId } from "../domain/cases";
import type { ChallengeId, RuleLabel, RuleValue } from "../domain/challenges";
import type { DesignFileError } from "../domain/design-file";
import type { JunctionShape, VehicleId } from "../domain/junction/params";
import type { PresetId } from "../domain/presets";
import type { RuleId } from "../domain/rules";
import type { CheckItem, CheckReason, StandardId, Verdict } from "../domain/standards";
import type {
  Diagnostic,
  DiagnosticSeverity,
  ModeGroup,
  PedestrianLos,
  SegmentKind,
} from "../domain/types";

type D<K extends RuleId> = Extract<Diagnostic, { id: K }>;
interface SegmentText {
  name: string;
  /** 剖面圖放不下全名時用 */
  short: string;
  /** 編輯卡片上的第二語言標示，沒有就留空 */
  alt: string;
  note: string;
}

export const zh = {
  lang: "zh" as "zh" | "en" | "ja",
  htmlLang: "zh-Hant",
  locale: "zh-TW",
  home: "/" as "/" | "/en" | "/ja",
  languageName: "繁體中文",
  languageNav: "語言",

  meta: {
    title: "StreetLab · 台灣人本街道斷面實驗室",
    description:
      "互動式台灣街道路權分配與人本交通試算：每小時運人量（雙向合計）、行人服務水準與台灣／日本／荷蘭街道對照。",
    embedTitle: "StreetLab 嵌入檢視",
    ogTitle: (name: string, rowM: number) => `${name}（${rowM} m）· StreetLab`,
    ogDescription: (capacity: string, seniorS: number, sidewalkM: number) =>
      `估算運人量（雙向合計）${capacity} 人／小時，高齡者過街 ${seniorS} 秒，實體人行道 ${sidewalkM} m。`,
  },
  loading: "載入街道斷面實驗室中…",
  disclaimer:
    "本工具為教學與前期溝通用的簡化估算模型，實際道路工程設計須以主管機關核定圖說與最新法規為準。",

  notices: {
    unknownPreset: "網址指定的模板不存在，已改用預設模板。",
    invalidQuery: "網址中的斷面參數格式無效，已自動退回預設模板。",
    invalidBaseline: "網址中的對照基準參數格式無效，已自動退回預設模板。",
  },

  app: {
    kicker: "STREETLAB · 台灣人本街道斷面實驗室",
    heading: "街道路權分配與運人效率試算",
    intro:
      "免登入、網址即設計稿。調整台灣都市常見路權配置，即時對照運人容量（雙向合計，人／小時）、行人服務水準與過街安全。",
    compareOn: "開啟前後對照",
    compareOff: "關閉前後對照",
    undo: "復原",
    redo: "重做",
    undone: "已復原上一步",
    redone: "已重做",
    copyLink: "複製分享連結",
    linkCopied: "已複製分享連結",
    clipboardBlocked: "無法存取剪貼簿，請直接複製瀏覽器網址列",
    exportTheme: "匯出配色",
    light: "淺色",
    dark: "深色",
    exportSvg: "匯出 SVG",
    exportPng: "匯出 PNG 圖卡",
    print: "列印／PDF 報告",
    toggleTheme: "切換淺色或深色模式",
    junctionSvgDone: "已下載路口平面圖 SVG",
    svgDone: "已下載向量 SVG 斷面圖",
    pngDone: "已匯出 2× 高解析 PNG 分享圖卡",
    pngFailed: "PNG 圖卡匯出失敗，請稍後再試",
    mirrored: "已依左半段左右對稱鏡像",
    baselineSet: "已把目前設計設為對照基準",
    presetLoaded: (label: string) => `已載入模板：${label}`,
    caseLoaded: (title: string, side: "before" | "after") =>
      `已載入案例：${title}（${side === "before" ? "改善前" : "改善後"}）`,
    caseCompared: (title: string) => `已開啟案例前後對照：${title}`,
    caseReset: (name: string) => `已重設為案例：${name}`,
    challengeStarted: (title: string) => `已開始挑戰：${title}。可用復原回到原本的設計`,
    challengeNote: (title: string, complete: boolean, passed: number, total: number) =>
      `挑戰「${title}」${complete ? "通過" : "進行中"} ${passed}／${total}（遊戲規則，非法規）`,
    presetsRegion: "預設台灣與跨國街道模板",
    presetsHeading: "快速載入模板 · Taiwan / Japan / Netherlands Presets",
    designName: "設計名稱",
    reset: "重設為目前模板",
    diagramRegion: "街道斷面工程圖",
    diagramHint: "點選任一斷面可直接選取並於下方微調寬度",
    showShade: "顯示遮蔭範圍",
    footer: "StreetLab · PINGWEI LI · 運輸學試算與模型假設公開於",
    openModel: "法規出處與模型假設",
  },

  views: {
    label: "檢視方式",
    section: "斷面設計",
    junction: "路口安全檢視",
    junctionLoading: "正在計算路口平面圖",
  },

  segments: {
    sidewalk: {
      name: "實體人行道",
      short: "人行道",
      alt: "Sidewalk",
      note: "最小淨寬 1.5 m（路寬 12 m 以下 1.2 m）：《市區道路及附屬工程設計標準》第 16 條；運量為模型假設",
    },
    "marked-sidewalk": {
      name: "標線型人行道",
      short: "標線人行",
      alt: "Marked Sidewalk",
      note: "模型假設（無實體阻隔易受占用，運能折減）",
    },
    arcade: {
      name: "騎樓",
      short: "騎樓",
      alt: "Arcade",
      note: "模型假設（納入台灣騎樓高低差與擺攤干擾折減）",
    },
    buffer: {
      name: "設施／植栽帶",
      short: "設施帶",
      alt: "Buffer / Trees",
      note: "容納路燈、電箱與行道樹，釋放人行道連續淨寬",
    },
    "refuge-island": {
      name: "中央庇護島",
      short: "庇護島",
      alt: "Refuge Island",
      note: "寬度以 1.5 m 以上為宜：《市區道路及附屬工程設計規範》15.2.5",
    },
    "bike-lane-protected": {
      name: "實體自行車道",
      short: "自行車道",
      alt: "Protected Bike Lane",
      note: "寬度下限 1.2 m：設計標準第 11 條；單向運量為模型假設（查無一手出處）",
    },
    "bike-lane-painted": {
      name: "標線自行車道",
      short: "自行車線",
      alt: "Painted Bike Lane",
      note: "模型假設（易受違停與車門開啟干擾，有效容量折減）",
    },
    "bus-lane": {
      name: "公車專用道",
      short: "公車道",
      alt: "Bus Lane",
      note: "最小寬 3.0 m：設計標準第 11 條；運量為模型假設，落在 NACTO 專用大眾運輸道 4,000–8,000 之內（次級來源）",
    },
    "lrt-lane": {
      name: "輕軌專用路權",
      short: "輕軌",
      alt: "LRT Right-of-Way",
      note: "高雄輕軌現況：每列滿載 250 人 × 尖峰每小時 6 班（高雄市捷運局）；是現行班表值，不是路權的最大潛力",
    },
    "motor-lane": {
      name: "汽機車車道",
      short: "車道",
      alt: "Motor Lane",
      note: "最小寬依道路等級：主要／次要 3.0 m、服務道路 2.8 m（設計標準第 11 條）；運量為模型假設，落在 NACTO 600–1,600 之內（次級來源）",
    },
    "scooter-lane": {
      name: "機車道",
      short: "機車道",
      alt: "Scooter Lane",
      note: "2.0 m 寬的值，隨寬度變動：《2022 年臺灣公路容量手冊》式 18.1 的飽和流率 × 綠燈占比 0.45（模型假設）× 每車 1.27 人（交通部 113 年調查）；是道路塞滿機車時的上限。最小寬 1.5 m：設計標準第 11 條",
    },
    "left-turn-lane": {
      name: "左轉專用道",
      short: "左轉道",
      alt: "Left-Turn Lane",
      note: "最小寬 2.7 m：設計標準第 13 條；只供路口轉向停等，不計入路段運量（模型假設）。是否「偏心」要看對向左轉道有沒有對齊，斷面圖看不出來",
    },
    "curb-zone": {
      name: "停車／臨停卸貨彎",
      short: "停車",
      alt: "Curb / Loading Zone",
      note: "整合路邊停車與外送／貨車臨停，減少車道遭違停佔用",
    },
    "bus-bay": {
      name: "公車停靠彎",
      short: "停靠彎",
      alt: "Bus Bay",
      note: "停靠區寬度最小 3.0 m：《市區道路及附屬工程設計規範》10.1.1",
    },
  } satisfies Record<SegmentKind, SegmentText>,

  diagram: {
    summaryItem: (name: string, widthM: number) => `${name} ${widthM} 公尺`,
    summaryJoin: "、",
    summary: (name: string, rowM: number, overflowM: string | null, items: string) =>
      `${name}（路權 ${rowM} 公尺${overflowM ? `，超出路權 ${overflowM} 公尺` : ""}）：由左至右為 ${items}`,
    segmentButton: (index: number, name: string, width: string) =>
      `第 ${index} 段 ${name} ${width}，選取並調整寬度`,
    shadeNote: "斜線：正午遮蔭示意，模型假設（未查證）",
    overflow: (m: string) => `超出路權 ${m} m`,
    total: (rowM: string, usedM: string) => `路權總寬 ${rowM} m（已用 ${usedM} m）`,
  },

  editor: {
    region: "街道斷面編輯器",
    rowWidth: "路權寬度",
    customRowWidth: "自訂路權寬度（公尺）",
    mirror: "左右對稱鏡像",
    paletteClose: "收合元件庫",
    paletteOpen: "+ 新增街道元件",
    progress: "路權配置進度",
    used: (used: string, row: string, rest: string) => `已用 ${used} m / ${row} m（${rest}）`,
    over: (m: string) => `超出 ${m} m`,
    full: "剛好排滿",
    remaining: (m: string) => `剩餘 ${m} m`,
    progressLabel: "已使用路權寬度",
    groups: { pedestrian: "行人與緩衝", transit: "自行車與大眾運輸", motor: "機動車與路側" },
    hintNarrow: "用「−／+」調寬度，按「▾」可移動、改方向或刪除。",
    hintWide: "可拖曳排序，或使用「←／→」與「−／+」以純鍵盤與觸控精調（由左至右對應斷面圖）。",
    narrower: (name: string, step: number) => `縮窄 ${name} ${step} 公尺`,
    wider: (name: string, step: number) => `加寬 ${name} ${step} 公尺`,
    more: (index: number, name: string) => `第 ${index} 段 ${name} 的更多操作`,
    moveLeft: (name: string) => `將 ${name} 左移`,
    moveRight: (name: string) => `將 ${name} 右移`,
    direction: "方向",
    directionLabel: (index: number, name: string) => `第 ${index} 段 ${name} 行車方向`,
    auto: (arrow: string) => (arrow ? `自動（${arrow}）` : "自動"),
    up: "↑ 上行",
    down: "↓ 下行",
    bi: "↕ 雙向共用",
    remove: (index: number, name: string) => `刪除第 ${index} 段 ${name}`,
  },

  metrics: {
    region: "運輸學指標與人本安全診斷",
    capacity: "估算運人量（雙向合計）",
    peoplePerHour: "人／小時",
    peakDirection: (n: string) => `單向最大（PPHPD）${n}`,
    physicalSidewalk: "實體人行道",
    allPedestrian: (m: string) => `全人行空間 ${m}m`,
    seniorCrossing: "高齡過街秒數",
    adultCrossing: (s: number, m: number) => `一般 ${s}s（${m}m）`,
    los: "行人服務水準（較差側）",
    side: (side: "left" | "right", los: PedestrianLos, m: number) =>
      `${side === "left" ? "左側" : "右側"} ${los}（有效 ${m}m）`,
    efficiencyHeading: "空間效率對比 · Space vs. People",
    efficiencyNote: "比較各運具「佔用多少路寬」與「貢獻多少每小時運人量（雙向合計）」",
    openFormulas: "檢視公式與法規出處",
    modes: {
      pedestrian: "行人空間",
      bike: "自行車道",
      transit: "大眾運輸（公車／輕軌）",
      motor: "汽機車車道",
    } satisfies Record<ModeGroup, string>,
    modeWidth: (m: number, pct: number) => `路寬 ${m}m（${pct}%）→`,
    modeCapacity: (n: string, pct: number) => `${n} 人／時（${pct}%）`,
    widthShare: "佔路寬",
    capacityShare: "運人量",
    demandHint: "調整尖峰雙向行人需求（觀察 Pedestrian LOS 變化）",
    demandValue: (n: string, los: PedestrianLos) => `${n} 人／小時 → LOS ${los}`,
    demandLabel: "尖峰雙向行人需求（人每小時）",
    diagnosticsHeading: "人本安全與法規診斷 · Diagnostics",
    diagnosticsNote: "依據台灣市區道路設計原則與過街暴露時間自動檢核",
    maxCrossing: "單次最大連續穿越距離",
    fireClear: "連續行車淨寬（消防車通行）",
    refuge: "中央庇護島（兩段式穿越）",
    present: "已設置",
    none: "無",
    speeds: (adult: string, senior: string) => `一般（${adult} m/s）／高齡（${senior} m/s）`,
    cleanTitle: "未偵測到常見人本安全地雷",
    cleanDetail: "此斷面在路權配置、實體人行道淨寬與連續過街暴露距離上符合 MVP 基本檢核原則。",
    ruleSource: "規則出處",
    ruleSourceLabel: (title: string) => `${title}：檢視規則出處`,
  },

  severity: {
    error: "錯誤",
    warn: "風險警告",
    info: "工程建議",
    pass: "符合",
  } satisfies Record<DiagnosticSeverity, string>,

  diagnostics: {
    "row-overflow": (d: D<"row-overflow">) => ({
      title: "斷面總寬度超出路權",
      detail: `目前已配置 ${d.usedM} m，超出 ${d.rowM} m 路權 ${d.overM} m。`,
    }),
    "no-physical-sidewalk": (_d: D<"no-physical-sidewalk">) => ({
      title: "缺乏實體人行道",
      detail:
        "整條斷面沒有實體人行道（僅靠標線或騎樓容易遭違停與障礙物阻斷），建議至少留設雙側或單側實體人行道。",
    }),
    "narrow-sidewalk": (d: D<"narrow-sidewalk">) => ({
      title: `實體人行道淨寬低於 ${d.minM} m`,
      detail: `偵測到 ${d.widthM} m 的實體人行道，低於《市區道路及附屬工程設計標準》第 16 條的最小淨寬 ${d.minM} m（設計規範 6.1 以 2.5 m 以上為宜）。`,
    }),
    "missing-refuge-island": (d: D<"missing-refuge-island">) => ({
      title: `穿越距離 ${d.thresholdM} m 以上但沒有庇護島`,
      detail: `行人單次連續穿越距離達 ${d.crossingM} m（高齡者約需 ${d.seniorS} 秒）。設計規範 15.2.5：行人穿越道 15 m 以上宜設、25 m 以上應設庇護島，寬度以 1.5 m 以上為宜。`,
    }),
    "narrow-refuge-island": (d: D<"narrow-refuge-island">) => ({
      title: d.belowCode ? "庇護島寬度不到 1.5 m" : "庇護島可再加寬到 1.8 m 以上",
      detail: `目前庇護島寬 ${d.widthM} m。設計規範 15.2.5 以 1.5 m 以上為宜；輪椅、嬰兒車或牽腳踏車停等，1.8 m 以上較寬裕（1.8 m 為模型假設，不是規範值）。`,
    }),
    "door-zone": (d: D<"door-zone">) => ({
      title: "自行車道位於路邊停車的開門區",
      detail: `自行車道與停車／臨停帶之間${d.gapM === 0 ? "沒有緩衝" : `只有 ${d.gapM} m 緩衝`}，車門打開可能撞到騎士。建議順序改為「人行道 → 自行車道 → 緩衝帶 → 停車帶 → 車道」，緩衝至少 ${d.minM} m。`,
    }),
    "marked-sidewalk-exposed": (d: D<"marked-sidewalk-exposed">) => ({
      title: "標線型人行道緊鄰寬車道",
      detail: `標線型人行道旁邊就是 ${d.laneM} m 以上的車道，中間沒有任何隔離。寬車道的車速通常較快，建議改成實體人行道，或加設緩衝帶、防撞桿。`,
    }),
    "sidewalk-without-buffer": (d: D<"sidewalk-without-buffer">) => ({
      title: "窄人行道旁沒有設施帶",
      detail: `${d.widthM} m 的實體人行道旁沒有獨立設施帶，變電箱、路燈或樹穴若設在人行道上，剩餘淨寬可能不足。設計標準第 16 條要求的是扣除設施後的淨寬。`,
    }),
    "narrow-lane": (d: D<"narrow-lane">) => ({
      title: `${zh.segments[d.kind].name}寬度不足`,
      detail: `目前 ${d.widthM} m，低於這類車道的下限 ${d.minM} m。`,
    }),
    "fire-access": (d: D<"fire-access">) =>
      d.clearM < d.minM
        ? {
            title: `連續行車淨寬不到 ${d.minM} m，消防車可能難以通行`,
            detail: `斷面上最寬的一段連續行車路幅只有 ${d.clearM} m（停車帶、停靠彎、庇護島與實體自行車道都不計入）。`,
          }
        : {
            title: `行車淨寬符合消防車通行需求（${d.clearM} m）`,
            detail:
              d.clearM >= d.tallM
                ? `最寬的一段連續行車路幅達 ${d.tallM} m 以上。這裡只檢查斷面寬度，淨高、轉彎半徑與救災活動空間要另外確認。`
                : `達到 ${d.minM} m，但不到 ${d.tallM} m；沿街有六層以上建築物時需要 ${d.tallM} m。`,
          },
    "wide-motor-lane": (d: D<"wide-motor-lane">) => ({
      title: "市區車道寬度 >= 3.5 m（可評估車道瘦身）",
      detail: `目前含有 ${d.widthM} m 車道；《市區道路及附屬工程設計標準》第 11 條的最小寬度為主要／次要道路 3.0 m、服務道路 2.8 m，可評估縮減至 3.0–3.25 m，把空間留給行人或庇護島（3.5 m 門檻為模型假設）。`,
    }),
    "missing-curb-zone": (_d: D<"missing-curb-zone">) => ({
      title: "幹道缺少路側臨停／卸貨空間",
      detail:
        "台灣商業或住宅幹道若未明確劃設避車彎或臨停卸貨區，最外側車道實務上容易被外送與貨車違停佔用。",
    }),
    "no-shade": (d: D<"no-shade">) => ({
      title: "人行空間缺乏遮蔭",
      detail: `整條斷面沒有騎樓，也沒有 ${d.minPlantingM} m 以上可種行道樹的設施帶或庇護島。夏季日照下步行舒適度可能偏低。這是舒適度提醒，不是法規或安全檢核。`,
    }),
  },

  rules: {
    "row-overflow": {
      title: "斷面超出路權",
      condition: "所有元件加總的寬度大於路權寬度",
      basis: "幾何檢查，不涉及法規",
    },
    "no-physical-sidewalk": {
      title: "缺乏實體人行道",
      condition: "整條斷面沒有任何實體人行道",
      basis: "本工具自訂",
    },
    "narrow-sidewalk": {
      title: "人行道淨寬不足",
      condition: "實體人行道小於 1.5 m；路權 12 m 以下為小於 1.2 m",
      basis: "《市區道路及附屬工程設計標準》第 16 條第 1 款",
    },
    "missing-refuge-island": {
      title: "穿越距離長但沒有庇護島",
      condition: "單次連續穿越 15 m 以上（宜設）或 25 m 以上（應設）且沒有庇護島",
      basis: "《市區道路及附屬工程設計規範》15.2.5",
    },
    "narrow-refuge-island": {
      title: "庇護島寬度",
      condition: "小於 1.5 m 警告；1.5 m 以上但不到 1.8 m 只提建議",
      basis: "1.5 m 出自《市區道路及附屬工程設計規範》15.2.5；1.8 m 為模型假設",
    },
    "door-zone": {
      title: "開門區衝突",
      condition: "自行車道與停車／臨停帶之間的緩衝不到 0.75 m",
      basis:
        "車門打開約 0.76 m（30 吋），FHWA-HRT-10-041 第 2 章轉述舊金山的研究。FHWA 2015 年的實體自行車道指引要求更寬，停車側緩衝至少 0.91 m（3 呎）",
    },
    "marked-sidewalk-exposed": {
      title: "標線型人行道緊鄰寬車道",
      condition: "標線型人行道旁直接是 3.25 m 以上的一般車道",
      basis: "本工具自訂",
    },
    "sidewalk-without-buffer": {
      title: "窄人行道旁沒有設施帶",
      condition: "實體人行道小於 2.0 m 且左右都沒有設施帶",
      basis:
        "《市區道路及附屬工程設計標準》第 16 條要求的是扣除設施後的淨寬；2.0 m 門檻為本工具自訂",
    },
    "narrow-lane": {
      title: "車道寬度不足",
      condition:
        "一般車道小於 2.8 m、公車專用道小於 3.0 m、機車道小於 1.5 m、左轉專用道小於 2.7 m、公車停靠彎小於 3.0 m、輕軌小於 3.2 m",
      basis:
        "《市區道路及附屬工程設計標準》第 11、13 條；停靠彎為《市區道路及附屬工程設計規範》10.1.1；輕軌 3.2 m 為模型假設",
    },
    "fire-access": {
      title: "消防車通行淨寬",
      condition: "連續且沒有實體阻隔的行車路幅小於 3.5 m 警告，達到就顯示通過",
      basis:
        "《劃設消防車輛救災活動空間指導原則》第 1 點（102 年修正）：供救助 5 層以下建築物的道路淨寬 3.5 m 以上、6 層以上 4 m 以上，淨高都是 4.5 m 以上。哪些元件算「沒有阻隔」是本工具的判斷",
    },
    "wide-motor-lane": {
      title: "車道過寬",
      condition: "一般車道 3.5 m 以上",
      basis: "台灣條文沒有這個門檻，本工具自訂",
    },
    "missing-curb-zone": {
      title: "缺少臨停／卸貨空間",
      condition: "路權 20 m 以上、機動車道 3 條以上，且沒有停車／臨停帶",
      basis: "本工具自訂",
    },
    "no-shade": {
      title: "人行空間缺乏遮蔭",
      condition: "有行人空間，但沒有騎樓，也沒有寬 0.75 m 以上的設施帶或庇護島",
      basis: "本工具自訂的舒適度提醒，模型假設（未查證）",
    },
  } satisfies Record<RuleId, { title: string; condition: string; basis: string }>,

  ruleStatus: { verified: "已查證", secondary: "次級來源", assumption: "模型假設" },
  /** 報告與新卡片用的完整標記 */
  unverified: "模型假設（未查證）",

  model: {
    title: "運輸學公式、法規出處與模型假設",
    intro: "所有數字均區分「規範參考」與「模型假設」，完整清冊同步維護於 docs/MODEL.md。",
    close: "關閉視窗",
    core: "核心幾何與過街假設",
    bullets: [
      "車道最小寬：快速道路 3.25 m、主要／次要道路 3.0 m、服務道路 2.8 m（《市區道路及附屬工程設計標準》第 11 條）；>= 3.5 m 標記為可評估車道瘦身（模型假設）。",
      "行人穿越速率：一般採 1.0 m/s（《道路交通標誌標線號誌設置規則》第 231 條）；高齡者／嬰兒車採 0.8 m/s，該條文是用於學童眾多地點，套用到高齡者屬模型假設。",
      "Pedestrian LOS（A–F）：門檻採《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）。左右兩側各承擔一半需求、分開評級，取較差的一側；兩邊各扣 0.3 m 側向淨距（模型假設）。預設以整小時需求換算、未扣除障礙物占用寬度，結果會比手冊方法樂觀。",
      "庇護島：行人穿越道 15 m 以上宜設、25 m 以上應設（《市區道路及附屬工程設計規範》15.2.5）。",
    ],
    rulesHeading: "診斷規則與出處",
    condition: (text: string) => `條件：${text}`,
    basis: (text: string) => `依據：${text}`,
    openSource: "開啟原文",
    openSourceLabel: (title: string) => `${title}：開啟原文`,
    baseHeading: "各元件單向運人容量（PPHPD）基準與出處狀態",
    thSegment: "元件",
    thBase: "基準運量",
    thSource: "出處／狀態",
  },

  compare: {
    region: "改善前後對照模式",
    heading: "改善前後對照 · Before / After",
    intro: "固定對照基準，量化目前編輯斷面帶來的運人效率與安全改善",
    baseline: "對照基準（Before）",
    custom: (name: string) => `自訂：${name}`,
    useCurrent: "把目前設計設為對照基準",
    tabsLabel: "改善前後斷面圖",
    beforeTab: "改善前 Before",
    afterTab: "改善後 After",
    beforeBadge: "BEFORE",
    afterBadge: "AFTER（編輯中）",
    beforeRegion: "改善前斷面圖",
    afterRegion: "改善後斷面圖",
    sidewalkNew: (range: string) => `原本沒有 · ${range}`,
    sidewalkNone: "原本沒有，目前也沒有",
    capacity: "總運人量變化（雙向合計）",
    crossing: "高齡過街時間變化",
    sidewalk: "實體人行道變化",
    warnings: "安全警告數變化",
    items: (value: string) => `${value} 項`,
  },

  cases: {
    region: "案例庫",
    toggle: (count: number) => `案例庫（依路寬分類，${count} 組前後對照）`,
    schematic: "示意斷面，非實測",
    schematicName: (name: string) => `${name}（示意斷面，非實測）`,
    intro: "所有案例都是示意斷面，非實測。地名只代表靈感來源，寬度與配置由本工具設定，不代表該路段的現況或規劃。",
    filter: "依路寬篩選",
    all: "全部",
    bands: {
      narrow: "8–12 m 巷弄",
      medium: "15–20 m 次要幹道",
      wide: "25–40 m 主要幹道",
    } satisfies Record<CaseBandId, string>,
    before: "改善前",
    after: "改善後",
    compare: "前後對照",
    loadBefore: (title: string) => `${title}：載入改善前`,
    loadAfter: (title: string) => `${title}：載入改善後`,
    compareLabel: (title: string) => `${title}：前後對照`,
  },

  /** 模板與案例的顯示文字；設計名稱在網址與存檔裡仍是中文原名（見 names.ts） */
  presets: {
    "khh-20m-before": {
      label: "高雄 20m 現況（車本型）",
      summary: "典型 20m 四線道：標線型人行道＋寬車道＋無中央庇護島，最外側常被違停佔用。",
      name: "高雄 20m 現況（車本型）",
    },
    "khh-20m-after": {
      label: "高雄 20m 人本改善版",
      summary: "車道瘦身至 3.0m、改為雙向二車道＋中央庇護島＋實體人行道與保護型自行車道＋避車彎。",
      name: "高雄 20m 人本改善版",
    },
    "tw-15m-school": {
      label: "台灣 15m 學區通學路",
      summary: "15m 次要道路透過車道瘦身（3.0m）換出雙側 2.25m 實體人行道與設施帶，保留一側家長接送臨停彎。",
      name: "台灣 15m 學區通學路",
    },
    "khh-30m-lrt": {
      label: "高雄 30m 輕軌人本幹道",
      summary: "模擬大順路／中華路級距 30m 幹道：中央雙線輕軌專用路權＋雙向車道＋寬實體人行道與設施帶。",
      name: "高雄 30m 輕軌人本幹道",
    },
    "jp-fukuoka-20m": {
      label: "日本福岡 20m 都市街道（對照組）",
      summary: "參考日本都市街道常見配置：雙側寬實體人行道＋植栽設施帶＋緊湊 3.0m 車道＋公車優先空間（簡化對照；人行道 3.0 m 高於日本《道路構造令》第 11 條的一般下限 2.0 m，但不到行人多路段的 3.5 m）。",
      name: "日本福岡 20m 都市街道",
    },
    "nl-crow-20m": {
      label: "荷蘭 20m 保護型街道（對照組）",
      summary: "荷蘭常見的保護型自行車道配置：雙側 2.0m 獨立保護型自行車道＋寬人行道＋植栽緩衝＋雙向單車道與庇護島（簡化對照，未依 CROW 手冊查證）。",
      name: "荷蘭 20m 保護型街道",
    },
  } satisfies Record<PresetId, { label: string; summary: string; name: string }>,

  caseText: {
    "lane-12m-calming": {
      title: "12m 鄰里巷弄（靈感：台北鄰里交通環境改善）",
      summary: "改善前雙側停車、沒有人行空間；改善後改為單車道與單側停車，兩側設實體人行道。",
      before: "12m 鄰里巷弄・改善前",
      after: "12m 鄰里巷弄・改善後",
    },
    "lane-12m-arcade": {
      title: "12m 老城區騎樓街（靈感：台南舊市區）",
      summary: "改善前騎樓外停滿車；改善後收窄行車空間，作為慢行共享街的近似表示。",
      before: "12m 騎樓街・改善前",
      after: "12m 騎樓街・改善後",
    },
    "road-20m-khh": {
      title: "20m 四線道改善（靈感：高雄一般道路）",
      summary: "與快速模板相同的兩組斷面：四線道改為雙向各一車道、庇護島、實體人行道與自行車道。",
      before: "高雄 20m 現況（車本型）",
      after: "高雄 20m 人本改善版",
    },
    "road-15m-station": {
      title: "15m 站前通學步道（靈感：日本站前道路）",
      summary: "改善後以設施帶分隔人車（代表護欄或植栽），車道收窄為 3.0 m。",
      before: "15m 站前道路・改善前",
      after: "15m 站前道路・改善後",
    },
    "boulevard-30m-lrt": {
      title: "30m 輕軌林蔭道（靈感：高雄大順路）",
      summary: "改善後中央為雙線輕軌，兩側各一車道、實體自行車道與植栽帶。",
      before: "30m 幹道・改善前",
      after: "30m 輕軌林蔭道・改善後",
    },
    "boulevard-30m-nl": {
      title: "30m 主幹道與獨立自行車道（靈感：荷蘭街道）",
      summary: "改善前雙向各三車道；改善後為雙向各二車道、雙側自行車道與中央綠帶。未依 CROW 手冊查證。",
      before: "30m 六線道・改善前",
      after: "30m 綠帶主幹道・改善後",
    },
    "boulevard-40m-bus": {
      title: "40m 林蔭大道與公車專用道（靈感：台北仁愛路）",
      summary: "改善後兩側設植栽帶與自行車道，中央雙向公車專用道以庇護島分隔。",
      before: "40m 大道・改善前",
      after: "40m 林蔭公車大道・改善後",
    },
    "boulevard-40m-separated": {
      title: "40m 快慢分隔幹道（靈感：台中台灣大道）",
      summary: "改善前機慢車集中在外側；改善後把外側改為人行道、植栽帶與實體自行車道。",
      before: "40m 快慢分隔・改善前",
      after: "40m 快慢分隔・改善後",
    },
  } satisfies Record<CaseId, { title: string; summary: string; before: string; after: string }>,

  customBaseline: "自訂基準",
  customDesign: "自訂斷面",

  challenges: {
    region: "挑戰模式",
    toggle: (count: number) => `路權改造挑戰（${count} 關）`,
    intro: "門檻是遊戲規則，不是法規。開始挑戰會換成該關的起始斷面，可用「復原」回到原本的設計。",
    level: (n: number, title: string) => `關卡 ${n}：${title}`,
    start: "開始挑戰",
    startLabel: (title: string) => `開始挑戰：${title}`,
    complete: "全部通過",
    running: "進行中",
    score: (passed: number, total: number) => `${passed}／${total}`,
    passed: "通過：",
    failed: "未通過：",
    current: (value: string) => `目前 ${value}`,
    footnote: "以預設模型參數計算；遮蔭與透水為模型假設（未查證）。門檻是遊戲規則，不是法規。",
    copyLink: "複製挑戰連結",
    restart: "重新開始本關",
    exit: "離開挑戰",
    list: {
      lane12: { title: "12m 巷弄通學路", summary: "讓輪椅在兩側都走得通，消防車也進得來。" },
      doorzone20: { title: "20m 商業街解除開門風險", summary: "保留臨停卸貨，讓自行車避開車門，並縮短過街。" },
      transit30: { title: "30m 大眾運輸優先幹道", summary: "引入公車或輕軌，同時給行人寬敞的空間。" },
      school15: { title: "15m 林蔭通學路", summary: "保留家長接送的臨停空間，同時讓孩子走在樹蔭下。" },
      green40: { title: "40m 透水林蔭大道", summary: "在大眾運輸與車道之外，留下雨水與樹蔭的空間。" },
    } satisfies Record<ChallengeId, { title: string; summary: string }>,
    rule: (r: RuleLabel): string => {
      switch (r.key) {
        case "fits": return `路權維持 ${r.n} m，且配置不超出`;
        case "bothSidewalks": return `左右兩側都有 ${r.n} m 以上的實體人行道`;
        case "fireAccess": return "連續行車淨寬 3.5 m 以上（消防車通行）";
        case "seniorCrossing": return `高齡者單次過街 ${r.n} 秒以內`;
        case "shade": return `行人空間遮蔭率 ${r.n}% 以上`;
        case "transit": return "設有公車專用道或輕軌";
        case "curbZone": return "至少一側有停車／臨停卸貨彎";
        case "bikeClear": return "有自行車道，且不在開門區";
        case "pphpdAtLeast": return `單向最大運人量 ${r.n.toLocaleString("en-US")} 以上（現況的 1.3 倍）`;
        case "protectedBike": return "有實體分隔的自行車道";
        case "losAB": return "行人服務水準 A 或 B";
        case "pphpdOver": return `單向最大運人量超過 ${r.n.toLocaleString("en-US")}`;
        case "curbStop": return "至少一側有停車／臨停彎";
        case "permeable": return `透水／綠地占路權 ${r.n}% 以上`;
        case "motorLanes": return `一般車道 ${r.n} 條以上`;
      }
    },
    value: (v: RuleValue): string => {
      switch (v.kind) {
        case "used": return `已用 ${v.usedM}／${v.rowM} m`;
        case "sides": return `左 ${v.leftM} m、右 ${v.rightM} m`;
        case "metres": return `${v.n} m`;
        case "seconds": return `${v.n} 秒`;
        case "percent": return v.n === null ? "沒有行人空間" : `${v.n}%`;
        case "installed": return v.ok ? "已設置" : "尚未設置";
        case "places": return `${v.n} 處`;
        case "bike": return { none: "沒有自行車道", exposed: "位於開門區", clear: "緩衝足夠" }[v.state];
        case "number": return v.n.toLocaleString("en-US");
        case "los": return `LOS ${v.los}`;
        case "count": return `${v.n} 條`;
      }
    },
  },

  climate: {
    region: "步行遮蔭與透水比例",
    heading: "步行遮蔭與透水 · Shade & Permeability",
    shade: "行人空間遮蔭率",
    permeable: "透水／綠地（占路權）",
    paved: "不透水鋪面",
    permeableSidewalk: "實體人行道採透水鋪面",
    note: (planting: number, crown: number, refugePct: number) =>
      `模型假設（未查證）：正午垂直投影；寬 ${planting} m 以上的設施帶與庇護島種有連續行道樹，樹冠半徑 ${crown} m；騎樓全部遮蔭。透水面積計入設施帶全寬與庇護島的 ${refugePct}%，未配置的路寬視為不透水。`,
  },

  embed: {
    capacity: "運人容量（雙向合計）",
    capacityValue: (n: string) => `${n} 人／時`,
    capacityDetail: "估算值 · 模型假設（未查證）",
    senior: "高齡者過街秒數",
    seconds: (n: number) => `${n} 秒`,
    seniorDetail: (m: number, speed: number) =>
      `${m} m ÷ ${speed} m/s · 高齡速率為模型假設（未查證）`,
    los: "行人服務水準 LOS",
    losDetail: (left: PedestrianLos, right: PedestrianLos) =>
      `左 ${left}・右 ${right} · 行人需求量為模型假設（未查證）`,
    toggle: "改善前後切換",
    credit: (disclaimer: string) => `StreetLab · PINGWEI LI。${disclaimer}`,
    openEditor: "在 StreetLab 開啟完整編輯器",
  },

  params: {
    summary: "進階參數（敏感度分析）",
    changed: "已調整",
    intro: "只影響這次瀏覽的試算，不會寫進分享連結；前後對照的兩邊使用同一組參數。",
    reset: "恢復預設參數",
    fields: {
      carOccupancy: {
        label: "小客車平均乘載",
        unit: "人／車",
        hint: "交通部 113 年調查的平日平均是 1.7；預設 1.3 為模型假設",
      },
      busesPerHour: { label: "公車每方向班次", unit: "班／時", hint: "預設 120 是高班次情境，一般路線遠低於此" },
      busLoad: { label: "公車每班載客", unit: "人", hint: "模型假設" },
      busStopLossPct: {
        label: "公車路邊停靠的車道容量損失",
        unit: "%",
        hint: "套用在沒有公車停靠彎那一側的最外側車道；預設 0（模型假設）",
      },
      peakHourFactor: {
        label: "行人尖峰小時係數（PHF）",
        unit: "",
        hint: "越小代表人潮越集中在 15 分鐘內，只影響行人服務水準",
      },
      shyDistanceM: { label: "人行道側向淨距（每邊）", unit: "m", hint: "行人與建築、路緣保持的距離（模型假設）" },
    },
  },

  drafts: {
    region: "草稿匣與設計檔",
    heading: "草稿匣與設計檔 · Drafts",
    intro: "草稿只存在這台裝置的這個瀏覽器，清除網站資料就會消失；要保存或交給別人，請匯出 JSON 檔。",
    name: "草稿名稱",
    save: "儲存目前設計",
    exportJson: "匯出 JSON 檔",
    exported: "已匯出 JSON 設計檔。",
    importJson: "匯入 JSON 檔",
    chooseFile: "選擇要匯入的設計檔",
    unavailable: "目前無法使用草稿匣。",
    needName: "請先輸入草稿名稱。",
    limit: (max: number) => `草稿匣最多 ${max} 份，請先刪掉不用的。`,
    saved: (name: string) => `已儲存草稿：${name}`,
    emptyName: "草稿名稱不能空白。",
    renamed: (name: string) => `已重新命名為：${name}`,
    deleted: (name: string) => `已刪除草稿：${name}`,
    restored: (name: string) => `已復原草稿：${name}`,
    tooLarge: "匯入失敗：檔案超過 64 KB，不是 StreetLab 設計稿。",
    unreadableFile: "匯入失敗：無法讀取這個檔案。",
    importFailed: (reason: string) => `匯入失敗：${reason}`,
    imported: (name: string) => `已匯入：${name}。可用「復原」回到匯入前。`,
    undoDelete: (name: string) => `復原刪除「${name}」`,
    blocked: "瀏覽器封鎖了網站資料，草稿匣無法使用；匯出與匯入 JSON 檔不受影響。",
    corrupt: "瀏覽器裡的草稿資料讀不懂，可能已損毀或來自較新的版本。在清除之前不會覆寫它。",
    downloadRaw: "下載原始資料",
    cleared: "已清除草稿資料。",
    confirmClear: "確定清除，無法復原",
    clear: "清除草稿資料",
    hidden: (n: number) => `另有 ${n} 筆讀不懂的草稿，原樣保留但不列出。`,
    empty: "還沒有草稿。",
    list: "已儲存的草稿",
    newName: "新的草稿名稱",
    confirm: "確定",
    cancel: "取消",
    meta: (rowM: number, count: number) => `${rowM} m · ${count} 段`,
    load: "載入",
    loadLabel: (name: string) => `載入草稿：${name}`,
    loaded: (name: string) => `已載入草稿：${name}。可用「復原」回到載入前。`,
    baseline: "設為對照基準",
    baselineLabel: (name: string) => `設為對照基準：${name}`,
    baselineSet: (name: string) => `已把「${name}」設為對照基準。`,
    rename: "重新命名",
    renameLabel: (name: string) => `重新命名草稿：${name}`,
    remove: "刪除",
    removeLabel: (name: string) => `刪除草稿：${name}`,
    storageFull: "瀏覽器的儲存空間已滿，這次沒有存進去。請刪掉幾份草稿，或改用匯出 JSON 檔。",
    storageBlocked: "瀏覽器不允許儲存網站資料，這次沒有存進去。可以改用匯出 JSON 檔。",
  },

  fileError: (e: DesignFileError): string => {
    switch (e.id) {
      case "tooLarge": return "檔案超過 64 KB，不是 StreetLab 設計稿。";
      case "notJson": return "檔案內容不是 JSON，無法讀取。";
      case "notDesign": return `不是 StreetLab 設計稿：需要 version 為 ${e.version} 與完整的 design 內容。`;
      case "name": return "設計名稱需為 1 到 80 個字。";
      case "rowWidth": return "路權寬度需為 8 到 40 公尺。";
      case "segmentCount": return "街道元件需為 1 到 24 段。";
      case "kind": return `第 ${e.at} 段的元件種類無法辨識。`;
      case "width": return `第 ${e.at} 段的寬度不是有效的數字。`;
      case "direction": return `第 ${e.at} 段的行車方向無法辨識。`;
      case "segment": return `第 ${e.at} 段的內容格式不正確。`;
      case "range": return `第 ${e.at} 段（${zh.segments[e.kind].name}）寬度 ${e.widthM} m，超出可調範圍 ${e.minM} 到 ${e.maxM} m。`;
      case "noDirection": return `第 ${e.at} 段（${zh.segments[e.kind].name}）沒有行車方向，檔案卻指定了方向。`;
    }
  },

  card: {
    kicker: "STREETLAB · 台灣人本街道斷面實驗室",
    title: (name: string, rowM: number) => `${name}（${rowM} m）`,
    capacity: "估算運人量（雙向合計／單向最大）",
    capacityValue: (total: string, peak: string) => `${total}／${peak} 人／時`,
    senior: "高齡者過街秒數（0.8 m/s）",
    seniorValue: (s: number, m: number) => `${s} 秒（${m} m）`,
    sidewalk: "實體人行道／服務水準（左・右）",
    sidewalkValue: (m: string, left: PedestrianLos, right: PedestrianLos) =>
      `${m} m · LOS ${left}・${right}`,
    compareTitle: "改善前後對照 · Before / After",
    custom: "使用自訂模型參數。",
    footer:
      "運人量為模型估算；LOS 門檻：2022 年臺灣公路容量手冊表 19.5。出處詳見 github.com/kbs0830/StreetLab（docs/MODEL.md） · PINGWEI LI",
  },

  report: {
    severity: { error: "錯誤", warn: "警告", info: "建議", pass: "通過" } satisfies Record<
      DiagnosticSeverity,
      string
    >,
    kicker: "STREETLAB · 台灣人本街道斷面實驗室 · PINGWEI LI",
    title: "街道斷面評估報告",
    subtitle: (name: string, rowM: number, date: string) =>
      `${name}（路權 ${rowM} m） · 列印日期 ${date}`,
    before: "改善前 Before",
    after: "改善後 After",
    sideTitle: (badge: string, name: string, rowM: number) => `${badge}：${name}（${rowM} m）`,
    leftToRight: (list: string) => `由左至右：${list}`,
    listJoin: "、",
    capacityHeading: "分運具運人容量（人／小時，雙向合計）",
    mode: "運具",
    beforeWidth: "改善前 路寬",
    beforeCapacity: "改善前 運人量",
    afterWidth: "改善後 路寬",
    afterCapacity: "改善後 運人量",
    total: "合計",
    peak: "單向最大（PPHPD）",
    capacityNote: "運人容量是量級比較用的估算值，基準值含模型假設（未查證），個別狀態見「元件基準出處」。",
    crossingHeading: "行人過街時間與服務水準（LOS）",
    item: "項目",
    beforeShort: "改善前",
    afterShort: "改善後",
    maxCrossing: "單次最大連續穿越距離",
    adult: (speed: string) => `一般行人過街（${speed} m/s）`,
    senior: (speed: number) => `高齡者過街（${speed} m/s，模型假設（未查證））`,
    seconds: (n: number) => `${n} 秒`,
    refuge: "中央庇護島",
    yes: "有",
    no: "無",
    sideRow: (side: "left" | "right") => `${side === "left" ? "左" : "右"}側行人空間（寬／有效寬／LOS）`,
    sideValue: (w: number, e: number, los: PedestrianLos) => `${w} m／${e} m／${los}`,
    demand: (n: string) => `尖峰雙向行人需求 ${n} 人／小時（模型假設（未查證））。`,
    customParams: (p: {
      carOccupancy: number;
      busesPerHour: number;
      busLoad: number;
      busStopLossPct: number;
      peakHourFactor: number;
      shyDistanceM: number;
    }) =>
      `本報告使用自訂模型參數：小客車乘載 ${p.carOccupancy} 人、公車每小時 ${p.busesPerHour} 班、每班 ${p.busLoad} 人、公車停靠損失 ${p.busStopLossPct}%、尖峰小時係數 ${p.peakHourFactor}、側向淨距 ${p.shyDistanceM} m。分享連結與 QR Code 不含這些參數。`,
    diagnosticsHeading: (badge: string) => `診斷與出處：${badge}`,
    noDiagnostics: "沒有觸發任何診斷規則。",
    basis: (status: string, basis: string) => `依據（${status}）：${basis}`,
    formulas: "計算公式",
    formulaList: (shyM: number) => [
      "過街秒數 = 單次最大連續穿越距離 ÷ 步行速率。",
      `行人流率 vp = 該側需求 ÷ 尖峰小時係數 ÷ 60 ÷ 有效寬度；有效寬度 = 寬度 − 2 × ${shyM} m（側向淨距，模型假設（未查證））。兩側取較差的等級。`,
      "LOS 門檻：《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）。",
      "運人容量 = 各元件基準值加總；單向最大（PPHPD）取兩個方向中較大者。",
    ],
    basesHeading: "元件基準出處",
    baseLine: (name: string, note: string) => `${name}：${note}`,
    sourcesHeading: "文獻出處",
    sources: [
      "《市區道路及附屬工程設計標準》（110-08-11 修正）",
      "《市區道路及附屬工程設計規範》（111-02-10 全文，對照 113、115 年公報修正）",
      "《道路交通標誌標線號誌設置規則》（115-03-11 修正）",
      "《2022 年臺灣公路容量手冊》第 18、19 章",
      "《劃設消防車輛救災活動空間指導原則》（102 年修正）",
    ],
    sourcesNote: "完整清冊與次級來源見 https://github.com/kbs0830/StreetLab 的 docs/MODEL.md。",
    qrLabel: "這份設計稿分享連結的 QR Code",
    qrScan: "掃描 QR Code 可還原這份設計稿",
    qrTooLong: "網址太長，放不進 QR Code，請用下列網址還原",
  },

  junction: {
    noRoad: "這個斷面沒有任何車行或路側空間，推不出路口。請先在斷面設計加入車道。",
    seconds: (v: string) => `${v} 秒`,
    extrapolated: "（外插）",
    vehicles: { car: "小客車", bus: "市區公車", truck: "大貨車" } satisfies Record<VehicleId, string>,
    vehicleSpecs: {
      car: "小客車",
      bus: "市區公車（大客車 12.2 m）",
      truck: "大貨車（單體，9 m）",
    } satisfies Record<VehicleId, string>,
    noExtension: "未外推",
    extension: (left: number, right: number) => `左側外推 ${left} m、右側外推 ${right} m`,
    shapes: { cross: "十字路口", t: "T 字路口" } satisfies Record<JunctionShape, string>,
    shapeOptions: { cross: "十字", t: "T 字" } satisfies Record<JunctionShape, string>,
    title: (name: string, shape: string, radius: number, setback: number, vehicle: string) =>
      `${name}：${shape}，R ${radius} m、行穿線退縮 ${setback} m、${vehicle}右轉`,
    planLabel: (title: string, longest: string, overlap: { crosswalk: string; curb: string } | null) =>
      `路口平面圖。${title}。行穿線最長連續穿越 ${longest}${
        overlap
          ? `，右轉掃掠範圍與出口行穿線重疊 ${overlap.crosswalk} 平方公尺，壓到人行道 ${overlap.curb} 平方公尺`
          : ""
      }。詳細數字見下方表格。`,
    walk: {
      before: "還沒走到車輛掃掠範圍",
      inside: "已在車輛掃掠範圍內",
      past: "已走過車輛掃掠範圍",
    },
    longest: "行穿線最長連續穿越",
    stages: (list: string) => `分段 ${list}`,
    stageJoin: "＋",
    noIsland: "沒有可停留的庇護島",
    clearance: "清道時間（一般／高齡）",
    pair: (a: string, b: string) => `${a}／${b}`,
    turnSpeed: "轉彎速率估計",
    pathNote: (path: string, radius: number, limited: boolean) =>
      `路徑半徑 ${path}（緣石半徑 ${radius} m）${limited ? "，已達車輛最小轉向半徑" : ""}`,
    offTracking: "內輪差（本次右轉最大值）",
    sweepCrosswalk: "掃掠與出口行穿線重疊",
    turnedNote: (deg: string) => `車頭到行穿線時車身已轉 ${deg} 度`,
    sweepCurb: "掃掠壓到人行道",
    curbNote: "這個車種照此路徑轉不過去，實際會借用其他車道",
    intro:
      "由目前斷面推導：橫交道路採用同一個斷面，靠右行駛，畫面下方的路段往上進入路口，右轉車繞右下角轉出。緣石線定在兩側行人空間的內緣，行穿線寬 3 m。本頁是靜態幾何示意，不是號誌時制或細部設計。",
    conditions: "路口條件",
    radius: "轉角半徑",
    vehicle: "轉彎車種",
    setback: "行穿線退縮",
    setbackNote: "由橫交道路緣石線起算；設置規則第 185 條以 3–5 m 為原則",
    extensionLabel: "路口人行道外推",
    extensionHelp: (note: string) => `只占用緣石邊的停車帶、停靠彎與設施帶。${note}`,
    lpi: "行人早開（LPI）",
    secondsUnit: "秒",
    lpiHelp: "行人比同向車輛先起步的秒數",
    metresSpoken: (v: number) => `${v} 公尺`,
    shape: "路口形狀",
    blindSpot: "顯示視線死角示意（模型假設（未查證），非量測視野）",
    planRegion: "路口平面圖",
    tableRegion: (title: string) => `${title}表格`,
    noTurn: "這個斷面沒有往路口方向的車道，因此不畫右轉軌跡。",
    radiusTable: "轉角半徑比較（小客車）",
    radiusHead: ["緣石半徑", "最長穿越", "比 12 m 少", "一般／高齡秒數", "轉彎速率估計"],
    radiusNote:
      "「比 12 m 少」的秒數以高齡步速計。速率公式是次級來源（NCHRP Report 672 簡化式，轉引自 Oregon DOT）；路徑半徑取緣石半徑加上車道中心到緣石的距離，是模型假設（未查證）。",
    setbackTable: (vehicle: string, radius: number) => `行穿線退縮比較（${vehicle}，R ${radius} m）`,
    setbackHead: ["退縮", "最長穿越", "與行穿線重疊", "壓到人行道", "到行穿線時已轉"],
    degrees: (v: string) => `${v} 度`,
    setbackTableNote: "重疊面積不一定隨退縮減少；車身轉得越正，駕駛越是正面看向行穿線，這一點是幾何推論，不是視野量測。",
    lpiTable: (s: number) => `行人早開 ${s} 秒：轉彎車起步時行人走到哪裡`,
    lpiHead: ["行人", "步速", "已走距離", "相對於右轉車"],
    adult: "一般",
    senior: "高齡",
    lpiNote: (span: { from: string; to: string } | null) =>
      `${span ? `右轉車掃過出口行穿線上距起步緣石 ${span.from} 到 ${span.to} 的範圍。` : ""}行人由右轉角起步。這是示意，不是號誌時制設計；時制屬於姐妹專案 SignalForge。`,
    clearTable: "清道時間（行人閃光時間）",
    clearHead: ["穿越段", "長度", "一般 1.0 m/s", "高齡 0.8 m/s"],
    stage: (n: number) => `第 ${n} 段`,
    wholeStage: "全段",
    oneGo: "一次走完（含庇護島）",
    clearNote: (twoStage: boolean) =>
      `${twoStage ? "有庇護島時，設置規則第 231 條取路緣到庇護島較寬的一段計算；行人分段穿越。" : "沒有庇護島，以全寬計算。"}1.0 m/s 是該條的一般值；0.8 m/s 條文用於學童眾多地點，用於高齡者是模型假設（未查證）。`,
    footnote:
      "車輛尺寸取自《市區道路及附屬工程設計規範》表 1.1。掃掠軌跡是單體車運動學模型，不含輪胎滑移、駕駛修正與借道；公式、限制與出處見",
    period: "。",
    plan: {
      adultMark: "成",
      seniorMark: "長",
      crossingWidth: (m: string) => `路緣到路緣 ${m} m`,
      setback: (m: number) => `退縮 ${m} m`,
      legendFull: "色帶：右轉掃掠範圍；虛線：右後輪；藍點：行人早開後位置。模型示意，非設計圖 · StreetLab · PINGWEI LI",
      legendCorner: "色帶：掃掠範圍；虛線：右後輪；藍點：行人",
    },
  },

  standards: {
    region: "檢核規範基準",
    heading: "檢核規範基準 · Standards",
    intro: "同一斷面改用不同國家的寬度要求對照。只比車道、人行道與實體自行車道的寬度，上方的台灣診斷不受影響。",
    select: "基準",
    names: { tw: "台灣", jp: "日本", nl: "荷蘭" } satisfies Record<StandardId, string>,
    items: {
      lane: "汽機車車道",
      sidewalk: "實體人行道",
      cycle: "實體自行車道",
    } satisfies Record<CheckItem, string>,
    verdicts: {
      met: "符合",
      "not-met": "不符合",
      "not-comparable": "無法比較",
    } satisfies Record<Verdict, string>,
    narrowest: (m: number) => `斷面中最窄 ${m} m`,
    reasons: {
      meets: "達到要求寬度。",
      below: "低於要求寬度。",
      absent: "斷面沒有這個元件。",
      "road-class": "下限依道路等級而定，本工具不判定道路等級。",
      approval: "只在受限於道路現況且經主管機關同意時容許。",
      volume: "依行人交通量而定：多的道路 3.5 m，其他 2 m。",
      exception: "只在地形等特別理由不得已時可縮到這個寬度。",
      unverified: "荷蘭的這項數值未能查證，不做比較。",
    } satisfies Record<CheckReason, string>,
    requirement: {
      tw: {
        lane: "快速道路 3.25 m 以上、主要與次要道路 3 m 以上、服務道路 2.8 m 以上",
        sidewalk: "淨寬 1.5 m 以上；道路寬度 12 m 以下 1.2 m 以上",
        cycle: "1.2 m 以上",
      },
      jp: {
        lane: "第 4 種普通道路：第 1 級 3.25 m、第 2・3 級 3 m；小型道路 2.75 m",
        sidewalk: "行人交通量多的道路 3.5 m 以上，其他 2 m 以上",
        cycle: "自行車道 2 m 以上；不得已時可縮至 1.5 m",
      },
      nl: {
        lane: "未查證",
        sidewalk: "未查證",
        cycle: "自行車道建議最小寬 2.3 m（兩人並騎）；是建議值，不是法律",
      },
    } satisfies Record<StandardId, Record<CheckItem, string>>,
    sources: {
      tw: {
        lane: "《市區道路及附屬工程設計標準》第 11 條",
        sidewalk: "《市區道路及附屬工程設計標準》第 16 條",
        cycle: "《市區道路及附屬工程設計標準》第 11 條",
      },
      jp: {
        lane: "《道路構造令》第 5 條（日本政令）",
        sidewalk: "《道路構造令》第 11 條（日本政令）",
        cycle: "《道路構造令》第 10 條（日本政令）",
      },
      nl: {
        lane: "",
        sidewalk: "",
        cycle: "CROW 官網文章 “CROW manual updates bike lane width recommendation”",
      },
    } satisfies Record<StandardId, Record<CheckItem, string>>,
    requirementLabel: "要求",
    sourceLabel: "出處",
    openSource: "開啟原文",
    openSourceLabel: (source: string) => `開啟原文：${source}`,
    note: "斷面寬度是元件寬度，不是扣除設施後的淨寬。荷蘭 CROW 手冊為付費出版品，本工具沒有讀過手冊本文。",
  },
};

export type Dict = typeof zh;
