/** 日本語。道路用語は《道路構造令》に合わせる。台湾の法令名は原文のまま、括弧で訳を付ける。 */
import type { Dict } from "./zh";

const STANDARD = "《市區道路及附屬工程設計標準》（台湾・市街地道路設計標準）";
const CODE = "《市區道路及附屬工程設計規範》（台湾・市街地道路設計規範）";
const HCM = "《2022 年臺灣公路容量手冊》（台湾道路容量マニュアル 2022）";
const MARKING = "《道路交通標誌標線號誌設置規則》（台湾・標識標示信号設置規則）";
const FIRE = "《劃設消防車輛救災活動空間指導原則》（台湾・消防活動空間の指針）";
const UNVERIFIED = "モデル仮定（未検証）";

export const ja: Dict = {
  lang: "ja",
  htmlLang: "ja",
  locale: "ja-JP",
  home: "/ja",
  languageName: "日本語",
  languageNav: "言語",

  meta: {
    title: "StreetLab · 人中心の街路断面ラボ",
    description:
      "台湾の街路の道路空間配分を試算するツール。1 時間あたりの輸送人数（双方向）、歩行者サービス水準、台湾・日本・オランダの街路比較。",
    embedTitle: "StreetLab 埋め込み表示",
    ogTitle: (name, rowM) => `${name}（${rowM} m）· StreetLab`,
    ogDescription: (capacity, seniorS, sidewalkM) =>
      `推定輸送人数（双方向）${capacity} 人/時、高齢者の横断時間 ${seniorS} 秒、歩道 ${sidewalkM} m。`,
  },
  loading: "StreetLab を読み込んでいます…",
  disclaimer:
    "本ツールは学習と初期の意見交換のための簡易推定モデルです。実際の道路設計は、所管機関が承認した図面と最新の法令に従ってください。",

  notices: {
    unknownPreset: "URL で指定されたテンプレートがないため、既定のテンプレートを表示しています。",
    invalidQuery: "URL の断面の指定が正しくないため、既定のテンプレートを表示しています。",
    invalidBaseline: "URL の比較基準の指定が正しくないため、既定のテンプレートを使います。",
  },

  app: {
    kicker: "STREETLAB · 人中心の街路断面ラボ",
    heading: "道路空間の配分と輸送効率の試算",
    intro:
      "登録不要で、URL がそのまま設計案になります。台湾の街路でよくある幅員構成を調整し、輸送人数（双方向）、歩行者サービス水準、横断の安全性を比べます。",
    compareOn: "改善前後を比較",
    compareOff: "比較を閉じる",
    undo: "元に戻す",
    redo: "やり直す",
    undone: "直前の操作を元に戻しました",
    redone: "やり直しました",
    copyLink: "共有リンクをコピー",
    linkCopied: "共有リンクをコピーしました",
    clipboardBlocked: "クリップボードを使えません。アドレスバーからコピーしてください",
    exportTheme: "出力の配色",
    light: "明色",
    dark: "暗色",
    exportSvg: "SVG を書き出す",
    exportPng: "PNG カードを書き出す",
    print: "印刷 / PDF レポート",
    toggleTheme: "画面の配色：暗色、明色の切り替え",
    junctionSvgDone: "交差点平面図の SVG をダウンロードしました",
    svgDone: "断面図の SVG をダウンロードしました",
    pngDone: "2 倍解像度の PNG カードを書き出しました",
    pngFailed: "PNG の書き出しに失敗しました。もう一度お試しください",
    mirrored: "左半分を左右対称に反映しました",
    baselineSet: "現在の設計を比較基準にしました",
    presetLoaded: (label) => `テンプレートを読み込みました：${label}`,
    caseLoaded: (title, side) => `事例を読み込みました：${title}（${side === "before" ? "改善前" : "改善後"}）`,
    caseCompared: (title) => `事例の前後比較を開きました：${title}`,
    caseReset: (name) => `事例に戻しました：${name}`,
    challengeStarted: (title) => `課題を開始しました：${title}。「元に戻す」で元の設計に戻れます`,
    challengeNote: (title, complete, passed, total) =>
      `課題「${title}」${complete ? "達成" : "挑戦中"} ${passed}/${total}（ゲームのルールで、法令ではありません）`,
    presetsRegion: "街路テンプレート",
    presetsHeading: "テンプレート · 台湾 / 日本 / オランダ",
    designName: "設計名",
    reset: "テンプレートに戻す",
    diagramRegion: "街路断面図",
    diagramHint: "図の要素を選ぶと、下で幅を調整できます",
    showShade: "日陰の範囲を表示",
    footer: "StreetLab · PINGWEI LI · 計算式とモデル仮定の公開先：",
    openModel: "法令の出典とモデル仮定",
  },

  views: {
    label: "表示",
    section: "断面設計",
    junction: "交差点の安全確認",
    junctionLoading: "交差点平面図を計算しています",
  },

  segments: {
    sidewalk: {
      name: "歩道",
      short: "歩道",
      alt: "",
      note: `最小有効幅員 1.5 m（道路幅 12 m 以下は 1.2 m）：${STANDARD}第 16 条。輸送量はモデル仮定`,
    },
    "marked-sidewalk": {
      name: "路面標示の歩行者空間",
      short: "標示歩道",
      alt: "",
      note: "モデル仮定（物理的な分離がなく占用されやすいため、輸送量を割り引く）",
    },
    arcade: {
      name: "騎楼（軒下通路）",
      short: "騎楼",
      alt: "",
      note: "モデル仮定（台湾の騎楼の段差や物の張り出しを考慮して割り引く）",
    },
    buffer: {
      name: "植樹帯・施設帯",
      short: "植樹帯",
      alt: "",
      note: "街路灯・配電箱・並木を収め、歩道の有効幅員を確保する",
    },
    "refuge-island": {
      name: "中央帯の交通島",
      short: "交通島",
      alt: "",
      note: `幅 1.5 m 以上が望ましい：${CODE}15.2.5`,
    },
    "bike-lane-protected": {
      name: "自転車道",
      short: "自転車道",
      alt: "",
      note: "幅の下限 1.2 m：設計標準第 11 条。一方向の輸送量はモデル仮定（一次資料なし）",
    },
    "bike-lane-painted": {
      name: "自転車通行帯",
      short: "通行帯",
      alt: "",
      note: "モデル仮定（違法駐車やドアの開放の影響を受けやすく、有効容量を割り引く）",
    },
    "bus-lane": {
      name: "バス専用車線",
      short: "バス専",
      alt: "",
      note: "最小幅 3.0 m：設計標準第 11 条。輸送量はモデル仮定で、NACTO の公共交通専用路 4,000–8,000 の範囲内（二次資料）",
    },
    "lrt-lane": {
      name: "LRT 専用軌道",
      short: "軌道",
      alt: "",
      note: "高雄 LRT の現状：1 編成の満員 250 人 × ピーク 1 時間 6 本（高雄市捷運局）。現行ダイヤの値で、軌道の最大能力ではない",
    },
    "motor-lane": {
      name: "車線",
      short: "車線",
      alt: "",
      note: "最小幅は道路の区分による：主要・補助幹線 3.0 m、生活道路 2.8 m（設計標準第 11 条）。輸送量はモデル仮定で、NACTO の 600–1,600 の範囲内（二次資料）",
    },
    "scooter-lane": {
      name: "二輪車専用車線",
      short: "二輪車",
      alt: "",
      note: `幅 2.0 m の値で、幅に比例：${HCM}式 18.1 の飽和交通流率 × 青時間比 0.45（モデル仮定）× 1 台 1.27 人（台湾交通部 2024 年調査）。二輪車で埋まった場合の上限。最小幅 1.5 m：設計標準第 11 条`,
    },
    "left-turn-lane": {
      name: "左折車線",
      short: "左折",
      alt: "",
      note: "最小幅 2.7 m：設計標準第 13 条。交差点の待ち行列用で、区間の輸送量には含めない（モデル仮定）。ずらし配置かどうかは断面図では分からない",
    },
    "curb-zone": {
      name: "停車帯（駐停車・荷さばき）",
      short: "停車帯",
      alt: "",
      note: "路上駐車と配送の停車をまとめ、車線がふさがれるのを減らす",
    },
    "bus-bay": {
      name: "バス停車帯",
      short: "バス停",
      alt: "",
      note: `停車部の幅は 3.0 m 以上：${CODE}10.1.1`,
    },
  },

  diagram: {
    summaryItem: (name, widthM) => `${name} ${widthM} m`,
    summaryJoin: "、",
    summary: (name, rowM, overflowM, items) =>
      `${name}（道路幅員 ${rowM} m${overflowM ? `、${overflowM} m 超過` : ""}）：左から ${items}`,
    segmentButton: (index, name, width) => `${index} 番目の${name} ${width}を選んで幅を調整`,
    shadeNote: "斜線：正午の日陰の目安。モデル仮定（未検証）",
    overflow: (m) => `幅員超過 ${m} m`,
    total: (rowM, usedM) => `道路幅員 ${rowM} m（使用 ${usedM} m）`,
  },

  editor: {
    region: "街路断面エディター",
    rowWidth: "道路幅員",
    customRowWidth: "道路幅員を指定（m）",
    mirror: "左右対称にする",
    paletteClose: "要素一覧を閉じる",
    paletteOpen: "+ 街路の要素を追加",
    progress: "幅員の使用状況",
    used: (used, row, rest) => `使用 ${used} m / ${row} m（${rest}）`,
    over: (m) => `${m} m 超過`,
    full: "ちょうど使い切り",
    remaining: (m) => `残り ${m} m`,
    progressLabel: "使用した道路幅員",
    groups: { pedestrian: "歩行者と緩衝帯", transit: "自転車と公共交通", motor: "自動車と路肩側" },
    hintNarrow: "「−／+」で幅を調整、「▾」で移動・方向の変更・削除。",
    hintWide: "ドラッグで並べ替えるか、「←／→」と「−／+」でキーボードやタッチで調整（左から順に断面図と対応）。",
    narrower: (name, step) => `${name}を ${step} m 狭くする`,
    wider: (name, step) => `${name}を ${step} m 広くする`,
    more: (index, name) => `${index} 番目の${name}のその他の操作`,
    moveLeft: (name) => `${name}を左へ移動`,
    moveRight: (name) => `${name}を右へ移動`,
    direction: "方向",
    directionLabel: (index, name) => `${index} 番目の${name}の通行方向`,
    auto: (arrow) => (arrow ? `自動（${arrow}）` : "自動"),
    up: "↑ 奥向き",
    down: "↓ 手前向き",
    bi: "↕ 対面通行",
    remove: (index, name) => `${index} 番目の${name}を削除`,
  },

  metrics: {
    region: "交通指標と安全の確認",
    capacity: "推定輸送人数（双方向）",
    peoplePerHour: "人/時",
    peakDirection: (n) => `片方向の最大（PPHPD）${n}`,
    physicalSidewalk: "歩道",
    allPedestrian: (m) => `歩行者空間の合計 ${m} m`,
    seniorCrossing: "高齢者の横断時間",
    adultCrossing: (s, m) => `一般 ${s} 秒（${m} m）`,
    los: "歩行者サービス水準（悪い側）",
    side: (side, los, m) => `${side === "left" ? "左側" : "右側"} ${los}（有効 ${m} m）`,
    efficiencyHeading: "空間と輸送人数の比較",
    efficiencyNote: "交通手段ごとの使う幅と、1 時間に運べる人数（双方向）を比べます",
    openFormulas: "計算式と出典を見る",
    modes: {
      pedestrian: "歩行者空間",
      bike: "自転車の通行空間",
      transit: "公共交通（バス・LRT）",
      motor: "自動車・二輪車の車線",
    },
    modeWidth: (m, pct) => `幅 ${m} m（${pct}%）→`,
    modeCapacity: (n, pct) => `${n} 人/時（${pct}%）`,
    widthShare: "幅の割合",
    capacityShare: "輸送人数",
    demandHint: "ピーク時の歩行者需要（双方向）を変えてサービス水準を確認",
    demandValue: (n, los) => `${n} 人/時 → LOS ${los}`,
    demandLabel: "ピーク時の歩行者需要（双方向、人/時）",
    diagnosticsHeading: "安全と法令の確認",
    diagnosticsNote: "台湾の市街地道路の設計原則と横断の危険にさらされる時間で自動確認",
    maxCrossing: "一度に渡る最長距離",
    fireClear: "連続する車道の有効幅（消防車）",
    refuge: "中央の交通島（二段階横断）",
    present: "あり",
    none: "なし",
    speeds: (adult, senior) => `一般（${adult} m/s）／高齢者（${senior} m/s）`,
    cleanTitle: "よくある安全上の問題は見つかりませんでした",
    cleanDetail: "この断面は、空間配分、歩道の有効幅員、横断距離の基本確認を満たしています。",
    ruleSource: "規則の出典",
    ruleSourceLabel: (title) => `${title}：規則の出典を見る`,
  },

  severity: { error: "エラー", warn: "注意", info: "提案", pass: "適合" },

  diagnostics: {
    "row-overflow": (d) => ({
      title: "断面が道路幅員を超えています",
      detail: `配置の合計は ${d.usedM} m で、道路幅員 ${d.rowM} m を ${d.overM} m 超えています。`,
    }),
    "no-physical-sidewalk": () => ({
      title: "歩道がありません",
      detail: "この断面には歩道がありません。路面標示や騎楼だけでは違法駐車や障害物でふさがれがちです。両側か片側に歩道を設けてください。",
    }),
    "narrow-sidewalk": (d) => ({
      title: `歩道の有効幅員が ${d.minM} m 未満です`,
      detail: `${d.widthM} m の歩道があり、${STANDARD}第 16 条の最小有効幅員 ${d.minM} m を下回ります（設計規範 6.1 は 2.5 m 以上が望ましいとする）。`,
    }),
    "missing-refuge-island": (d) => ({
      title: `横断距離が ${d.thresholdM} m 以上で交通島がありません`,
      detail: `一度に ${d.crossingM} m を渡る必要があります（高齢者で約 ${d.seniorS} 秒）。設計規範 15.2.5：横断歩道は 15 m 以上で設置が望ましく、25 m 以上は必須。幅は 1.5 m 以上が望ましい。`,
    }),
    "narrow-refuge-island": (d) => ({
      title: d.belowCode ? "交通島の幅が 1.5 m 未満です" : "交通島は 1.8 m 以上に広げる余地があります",
      detail: `交通島の幅は ${d.widthM} m です。設計規範 15.2.5 は 1.5 m 以上を推奨。車いす・ベビーカー・自転車を押す人が待つには 1.8 m 以上が余裕あり（1.8 m はモデル仮定で、規範値ではありません）。`,
    }),
    "door-zone": (d) => ({
      title: "自転車の通行空間がドア開放の範囲にあります",
      detail: `自転車の通行空間と停車帯の間に${d.gapM === 0 ? "緩衝がありません" : `${d.gapM} m しか緩衝がありません`}。開いたドアが自転車に当たるおそれがあります。「歩道 → 自転車道 → 緩衝帯 → 停車帯 → 車線」の順にし、緩衝を ${d.minM} m 以上確保してください。`,
    }),
    "marked-sidewalk-exposed": (d) => ({
      title: "路面標示の歩行者空間が広い車線に接しています",
      detail: `路面標示だけの歩行者空間が ${d.laneM} m 以上の車線に直接接しています。広い車線は速度が上がりがちです。歩道にするか、緩衝帯やポールを設けてください。`,
    }),
    "sidewalk-without-buffer": (d) => ({
      title: "狭い歩道に植樹帯がありません",
      detail: `${d.widthM} m の歩道に独立した施設帯がなく、配電箱・街路灯・植桝が歩道上にあると有効幅員が不足するおそれがあります。設計標準第 16 条は施設を除いた有効幅員を求めています。`,
    }),
    "narrow-lane": (d) => ({
      title: `${ja.segments[d.kind].name}の幅が不足しています`,
      detail: `現在 ${d.widthM} m で、この車線の下限 ${d.minM} m を下回ります。`,
    }),
    "fire-access": (d) =>
      d.clearM < d.minM
        ? {
            title: `連続する車道の有効幅が ${d.minM} m 未満で、消防車が通りにくいおそれがあります`,
            detail: `最も広い連続車道でも ${d.clearM} m です（停車帯、バス停車帯、交通島、自転車道は含みません）。`,
          }
        : {
            title: `車道の幅は消防車の通行条件を満たします（${d.clearM} m）`,
            detail:
              d.clearM >= d.tallM
                ? `連続車道の幅は ${d.tallM} m 以上あります。ここでは幅だけを確認しているため、高さ、回転半径、活動空間は別途確認してください。`
                : `${d.minM} m 以上ですが ${d.tallM} m 未満です。沿道に 6 階以上の建物がある場合は ${d.tallM} m が必要です。`,
          },
    "wide-motor-lane": (d) => ({
      title: "車線幅が 3.5 m 以上（縮小を検討）",
      detail: `${d.widthM} m の車線があります。設計標準第 11 条の最小幅は主要・補助幹線 3.0 m、生活道路 2.8 m で、3.0–3.25 m に縮めて歩行者や交通島に回す余地があります（3.5 m の基準はモデル仮定）。`,
    }),
    "missing-curb-zone": () => ({
      title: "幹線に停車・荷さばきの空間がありません",
      detail: "台湾の商業・住宅地の幹線では、停車帯がないと外側の車線が配送車の違法駐車でふさがれがちです。",
    }),
    "no-shade": (d) => ({
      title: "歩行者空間に日陰がありません",
      detail: `騎楼がなく、並木を植えられる幅 ${d.minPlantingM} m 以上の植樹帯や交通島もありません。夏は歩きにくい可能性があります。快適性の注意であり、法令や安全の確認ではありません。`,
    }),
  },

  rules: {
    "row-overflow": {
      title: "断面が道路幅員を超過",
      condition: "要素の幅の合計が道路幅員より大きい",
      basis: "幾何の確認で、法令とは無関係",
    },
    "no-physical-sidewalk": { title: "歩道がない", condition: "断面に歩道が一つもない", basis: "本ツール独自" },
    "narrow-sidewalk": {
      title: "歩道の有効幅員不足",
      condition: "歩道が 1.5 m 未満。道路幅員 12 m 以下では 1.2 m 未満",
      basis: `${STANDARD}第 16 条第 1 号`,
    },
    "missing-refuge-island": {
      title: "横断距離が長く交通島がない",
      condition: "一度に渡る距離が 15 m 以上（望ましい）または 25 m 以上（必須）で交通島がない",
      basis: `${CODE}15.2.5`,
    },
    "narrow-refuge-island": {
      title: "交通島の幅",
      condition: "1.5 m 未満は注意。1.5 m 以上 1.8 m 未満は提案のみ",
      basis: `1.5 m は${CODE}15.2.5。1.8 m はモデル仮定`,
    },
    "door-zone": {
      title: "ドア開放との衝突",
      condition: "自転車の通行空間と停車帯の間の緩衝が 0.75 m 未満",
      basis:
        "開いたドアは約 0.76 m（30 インチ）。FHWA-HRT-10-041 第 2 章がサンフランシスコの研究を引用。FHWA の 2015 年の分離自転車道ガイドはより広く、駐車側に 0.91 m（3 フィート）以上を求める",
    },
    "marked-sidewalk-exposed": {
      title: "路面標示の歩行者空間が広い車線に接する",
      condition: "路面標示の歩行者空間が 3.25 m 以上の車線に直接接する",
      basis: "本ツール独自",
    },
    "sidewalk-without-buffer": {
      title: "狭い歩道に植樹帯がない",
      condition: "歩道が 2.0 m 未満で、両隣に植樹帯がない",
      basis: `${STANDARD}第 16 条は施設を除いた有効幅員を求める。2.0 m の基準は本ツール独自`,
    },
    "narrow-lane": {
      title: "車線幅の不足",
      condition: "車線 2.8 m 未満、バス専用車線 3.0 m 未満、二輪車専用車線 1.5 m 未満、左折車線 2.7 m 未満、バス停車帯 3.0 m 未満、LRT 3.2 m 未満",
      basis: `${STANDARD}第 11・13 条。バス停車帯は${CODE}10.1.1。LRT の 3.2 m はモデル仮定`,
    },
    "fire-access": {
      title: "消防車の通行幅",
      condition: "連続して障害物のない車道が 3.5 m 未満なら注意、満たせば適合と表示",
      basis: `${FIRE}第 1 点（2013 年改正）：5 階以下の建物の救助には有効幅 3.5 m 以上、6 階以上は 4 m 以上、高さはいずれも 4.5 m 以上。どの要素を「障害物なし」とするかは本ツールの判断`,
    },
    "wide-motor-lane": {
      title: "車線が広すぎる",
      condition: "車線が 3.5 m 以上",
      basis: "台湾の条文にこの基準はなく、本ツール独自",
    },
    "missing-curb-zone": {
      title: "停車・荷さばき空間がない",
      condition: "道路幅員 20 m 以上、車線 3 本以上で停車帯がない",
      basis: "本ツール独自",
    },
    "no-shade": {
      title: "歩行者空間に日陰がない",
      condition: "歩行者空間があるのに、騎楼も幅 0.75 m 以上の植樹帯・交通島もない",
      basis: "本ツール独自の快適性の注意。モデル仮定（未検証）",
    },
  },

  ruleStatus: { verified: "確認済み", secondary: "二次資料", assumption: "モデル仮定" },
  unverified: UNVERIFIED,

  model: {
    title: "計算式・法令の出典・モデル仮定",
    intro: "すべての数値は「法令の参照」か「モデル仮定」に区分しています。一覧は docs/MODEL.md にあります。",
    close: "閉じる",
    core: "基本の幾何と横断の仮定",
    bullets: [
      `車線の最小幅：快速道路 3.25 m、主要・補助幹線 3.0 m、生活道路 2.8 m（${STANDARD}第 11 条）。3.5 m 以上は縮小を検討できる車線として表示（モデル仮定）。`,
      `歩行速度：一般 1.0 m/s（${MARKING}第 231 条）。高齢者・ベビーカーは 0.8 m/s。同条の 0.8 m/s は児童の多い場所向けで、高齢者への適用はモデル仮定。`,
      `歩行者 LOS（A–F）：しきい値は${HCM}表 19.5 の水平歩道（商業地区）。左右が需要を半分ずつ受け持つとして別々に評価し、悪い方を表示。両側から各 0.3 m を控除（モデル仮定）。1 時間の需要で換算し、障害物の占有幅は引いていないため、マニュアルの方法より良い結果になります。`,
      `交通島：横断歩道が 15 m 以上なら設置が望ましく、25 m 以上は必須（${CODE}15.2.5）。`,
    ],
    rulesHeading: "確認の規則と出典",
    condition: (text) => `条件：${text}`,
    basis: (text) => `根拠：${text}`,
    openSource: "原文を開く",
    openSourceLabel: (title) => `${title}：原文を開く`,
    baseHeading: "要素ごとの片方向輸送能力（PPHPD）の基準値と出典の状態",
    thSegment: "要素",
    thBase: "基準値",
    thSource: "出典・状態",
  },

  compare: {
    region: "改善前後の比較",
    heading: "改善前後の比較",
    intro: "比較基準を固定して、編集中の断面の効果を数値で確認します",
    baseline: "比較基準（改善前）",
    custom: (name) => `指定：${name}`,
    useCurrent: "現在の設計を比較基準にする",
    tabsLabel: "改善前後の断面図",
    beforeTab: "改善前",
    afterTab: "改善後",
    beforeBadge: "改善前",
    afterBadge: "改善後（編集中）",
    beforeRegion: "改善前の断面図",
    afterRegion: "改善後の断面図",
    sidewalkNew: (range) => `もとはなし · ${range}`,
    sidewalkNone: "もとも現在もなし",
    capacity: "輸送人数の変化（双方向）",
    crossing: "高齢者の横断時間の変化",
    sidewalk: "歩道幅の変化",
    warnings: "安全上の注意の増減",
    items: (value) => `${value} 件`,
  },

  cases: {
    region: "事例集",
    toggle: (count) => `事例集（道路幅員別、前後比較 ${count} 組）`,
    schematic: "模式断面（実測ではありません）",
    schematicName: (name) => `${name}（模式断面）`,
    intro: "すべての事例は模式断面で、実測ではありません。地名は着想元を示すだけで、幅と構成は本ツールが設定したものです。実際の街路の現状や計画ではありません。",
    filter: "道路幅員で絞り込む",
    all: "すべて",
    bands: { narrow: "8–12 m の路地", medium: "15–20 m の補助幹線", wide: "25–40 m の幹線" },
    before: "改善前",
    after: "改善後",
    compare: "前後比較",
    loadBefore: (title) => `${title}：改善前を読み込む`,
    loadAfter: (title) => `${title}：改善後を読み込む`,
    compareLabel: (title) => `${title}：前後比較`,
  },

  presets: {
    "khh-20m-before": {
      label: "高雄 20m 現状（車中心）",
      summary: "典型的な 20m の 4 車線：路面標示の歩行者空間と広い車線、交通島なし。",
      name: "高雄 20m 現状（車中心）",
    },
    "khh-20m-after": {
      label: "高雄 20m 人中心の改善案",
      summary: "3.0m の 2 車線、交通島、歩道、自転車道、停車帯。",
      name: "高雄 20m 人中心の改善案",
    },
    "tw-15m-school": {
      label: "台湾 15m 通学路",
      summary: "車線を狭めて歩道と植樹帯を確保し、片側に送迎の停車帯を残す。",
      name: "台湾 15m 通学路",
    },
    "khh-30m-lrt": {
      label: "高雄 30m LRT 幹線",
      summary: "中央の LRT 複線、双方向の車線、広い歩道と植樹帯。",
      name: "高雄 30m LRT 幹線",
    },
    "jp-fukuoka-20m": {
      label: "福岡 20m 都市街路（対照）",
      summary: "日本の都市街路でよくある構成：両側の広い歩道、植樹帯、3.0 m の車線、公共交通の優先空間（簡略な対照例。歩道 3.0 m は《道路構造令》第 11 条の一般の下限 2.0 m を上回るが、歩行者の多い道路の 3.5 m には届かない）。",
      name: "福岡 20m 都市街路",
    },
    "nl-crow-20m": {
      label: "オランダ 20m 分離型街路（対照）",
      summary: "オランダでよくある分離型の構成：両側 2.0 m の自転車道、広い歩道、植樹帯、各 1 車線と交通島（簡略な対照例。CROW のマニュアルでは確認していない）。",
      name: "オランダ 20m 分離型街路",
    },
  },

  caseText: {
    "lane-12m-calming": {
      title: "12m 住宅地の路地（着想：台北の生活道路対策）",
      summary: "改善前は両側駐車で歩行者空間なし。改善後は 1 車線と片側駐車にし、両側に歩道。",
      before: "12m 住宅地の路地・改善前",
      after: "12m 住宅地の路地・改善後",
    },
    "lane-12m-arcade": {
      title: "12m 旧市街の騎楼通り（着想：台南の旧市街）",
      summary: "改善前は騎楼の外が駐車で埋まる。改善後は車道を狭め、低速の共存道路を近似。",
      before: "12m 騎楼通り・改善前",
      after: "12m 騎楼通り・改善後",
    },
    "road-20m-khh": {
      title: "20m 4 車線道路の改善（着想：高雄の一般道路）",
      summary: "テンプレートと同じ組：4 車線を片側 1 車線にし、交通島・歩道・自転車道を整備。",
      before: "高雄 20m 現状（車中心）",
      after: "高雄 20m 人中心の改善案",
    },
    "road-15m-station": {
      title: "15m 駅前の通学路（着想：日本の駅前道路）",
      summary: "改善後は植樹帯（柵や植栽を表す）で歩車を分け、車線を 3.0 m に。",
      before: "15m 駅前道路・改善前",
      after: "15m 駅前道路・改善後",
    },
    "boulevard-30m-lrt": {
      title: "30m LRT の並木道（着想：高雄の大順路）",
      summary: "改善後は中央に LRT 複線、両側に各 1 車線、自転車道と植樹帯。",
      before: "30m 幹線・改善前",
      after: "30m LRT 並木道・改善後",
    },
    "boulevard-30m-nl": {
      title: "30m 幹線と独立した自転車道（着想：オランダの街路）",
      summary: "片側 3 車線を 2 車線にし、両側の自転車道と中央の緑地帯を設置。CROW のマニュアルでは未確認。",
      before: "30m 6 車線・改善前",
      after: "30m 緑地帯の幹線・改善後",
    },
    "boulevard-40m-bus": {
      title: "40m 並木大通りとバス専用車線（着想：台北の仁愛路）",
      summary: "改善後は両側に植樹帯と自転車道、中央の双方向バス専用車線を交通島で分離。",
      before: "40m 大通り・改善前",
      after: "40m 並木のバス大通り・改善後",
    },
    "boulevard-40m-separated": {
      title: "40m 緩急分離の幹線（着想：台中の台湾大道）",
      summary: "改善前は外側に二輪車と緩速車線。改善後は歩道・植樹帯・自転車道に転換。",
      before: "40m 緩急分離・改善前",
      after: "40m 緩急分離・改善後",
    },
  },

  customBaseline: "指定の比較基準",
  customDesign: "指定の断面",

  challenges: {
    region: "課題モード",
    toggle: (count) => `道路空間の再配分に挑戦（${count} 問）`,
    intro: "目標はゲームのルールで、法令ではありません。開始すると課題の初期断面に切り替わります。「元に戻す」で元の設計に戻れます。",
    level: (n, title) => `第 ${n} 問：${title}`,
    start: "挑戦する",
    startLabel: (title) => `挑戦する：${title}`,
    complete: "すべて達成",
    running: "挑戦中",
    score: (passed, total) => `${passed}/${total}`,
    passed: "達成：",
    failed: "未達成：",
    current: (value) => `現在 ${value}`,
    footnote: "既定のモデル条件で計算しています。日陰と透水はモデル仮定（未検証）。目標はゲームのルールで、法令ではありません。",
    copyLink: "課題のリンクをコピー",
    restart: "この課題をやり直す",
    exit: "課題を終了",
    list: {
      lane12: { title: "12m の路地の通学路", summary: "両側を車いすが通れるようにし、消防車も入れるように。" },
      doorzone20: { title: "20m 商店街のドア衝突を解消", summary: "荷さばき空間を残しつつ、自転車をドアから離し、横断を短く。" },
      transit30: { title: "30m 公共交通優先の幹線", summary: "バスか LRT を導入し、歩行者にも広い空間を。" },
      school15: { title: "15m の木陰の通学路", summary: "送迎の停車空間を残し、子どもが木陰を歩けるように。" },
      green40: { title: "40m の透水性の並木大通り", summary: "公共交通と車線に加え、雨水と木陰の空間を残す。" },
    },
    rule: (r) => {
      switch (r.key) {
        case "fits": return `道路幅員 ${r.n} m のまま、はみ出さない`;
        case "bothSidewalks": return `両側に ${r.n} m 以上の歩道がある`;
        case "fireAccess": return "連続する車道が 3.5 m 以上（消防車の通行）";
        case "seniorCrossing": return `高齢者が ${r.n} 秒以内に渡れる`;
        case "shade": return `歩行者空間の日陰率 ${r.n}% 以上`;
        case "transit": return "バス専用車線か LRT がある";
        case "curbZone": return "少なくとも片側に停車帯がある";
        case "bikeClear": return "自転車の通行空間があり、ドア開放の範囲外";
        case "pphpdAtLeast": return `片方向の最大輸送人数 ${r.n.toLocaleString("ja-JP")} 以上（現状の 1.3 倍）`;
        case "protectedBike": return "自転車道がある";
        case "losAB": return "歩行者サービス水準 A か B";
        case "pphpdOver": return `片方向の最大輸送人数が ${r.n.toLocaleString("ja-JP")} を超える`;
        case "curbStop": return "少なくとも片側に停車の空間がある";
        case "permeable": return `透水・緑地が道路幅員の ${r.n}% 以上`;
        case "motorLanes": return `車線が ${r.n} 本以上`;
      }
    },
    value: (v) => {
      switch (v.kind) {
        case "used": return `使用 ${v.usedM}/${v.rowM} m`;
        case "sides": return `左 ${v.leftM} m、右 ${v.rightM} m`;
        case "metres": return `${v.n} m`;
        case "seconds": return `${v.n} 秒`;
        case "percent": return v.n === null ? "歩行者空間なし" : `${v.n}%`;
        case "installed": return v.ok ? "設置済み" : "未設置";
        case "places": return `${v.n} か所`;
        case "bike": return { none: "自転車の通行空間なし", exposed: "ドア開放の範囲内", clear: "緩衝は十分" }[v.state];
        case "number": return v.n.toLocaleString("ja-JP");
        case "los": return `LOS ${v.los}`;
        case "count": return `${v.n} 本`;
      }
    },
  },

  climate: {
    region: "日陰と透水の割合",
    heading: "日陰と透水",
    shade: "歩行者空間の日陰率",
    permeable: "透水・緑地（幅員比）",
    paved: "不透水の舗装",
    permeableSidewalk: "歩道を透水性舗装にする",
    note: (planting, crown, refugePct) =>
      `${UNVERIFIED}：正午の鉛直投影。幅 ${planting} m 以上の植樹帯と交通島には連続した並木があり、樹冠半径は ${crown} m。騎楼はすべて日陰。透水面積は植樹帯の全幅と交通島の ${refugePct}% を算入し、未配置の幅は不透水とします。`,
  },

  embed: {
    capacity: "輸送人数（双方向）",
    capacityValue: (n) => `${n} 人/時`,
    capacityDetail: `推定値 · ${UNVERIFIED}`,
    senior: "高齢者の横断時間",
    seconds: (n) => `${n} 秒`,
    seniorDetail: (m, speed) => `${m} m ÷ ${speed} m/s · 高齢者の速度はモデル仮定（未検証）`,
    los: "歩行者サービス水準 LOS",
    losDetail: (left, right) => `左 ${left}・右 ${right} · 歩行者需要はモデル仮定（未検証）`,
    toggle: "改善前後の切り替え",
    credit: (disclaimer) => `StreetLab · PINGWEI LI。${disclaimer}`,
    openEditor: "StreetLab で編集画面を開く",
  },

  params: {
    summary: "詳細条件（感度分析）",
    changed: "変更あり",
    intro: "この閲覧中の試算にだけ反映し、共有リンクには含みません。前後比較の両方に同じ条件を使います。",
    reset: "既定値に戻す",
    fields: {
      carOccupancy: { label: "乗用車の平均乗車人数", unit: "人/台", hint: "台湾交通部 2024 年調査の平日平均は 1.7。既定の 1.3 はモデル仮定" },
      busesPerHour: { label: "バスの片方向の本数", unit: "本/時", hint: "既定の 120 は高頻度の想定で、一般の路線はずっと少ない" },
      busLoad: { label: "バス 1 台の乗客数", unit: "人", hint: "モデル仮定" },
      busStopLossPct: { label: "路上のバス停車による車線容量の損失", unit: "%", hint: "バス停車帯がない側の外側車線に適用。既定は 0（モデル仮定）" },
      peakHourFactor: { label: "歩行者のピーク時間係数（PHF）", unit: "", hint: "小さいほど 15 分間に人が集中。歩行者サービス水準だけに影響" },
      shyDistanceM: { label: "歩道の側方余裕（片側）", unit: "m", hint: "建物や縁石から歩行者が離れる距離（モデル仮定）" },
    },
  },

  drafts: {
    region: "下書きと設計ファイル",
    heading: "下書きと設計ファイル",
    intro: "下書きはこの端末のこのブラウザーにだけ保存され、サイトのデータを消すと失われます。保存や受け渡しには JSON ファイルを書き出してください。",
    name: "下書きの名前",
    save: "現在の設計を保存",
    exportJson: "JSON を書き出す",
    exported: "JSON の設計ファイルを書き出しました。",
    importJson: "JSON を読み込む",
    chooseFile: "読み込む設計ファイルを選択",
    unavailable: "現在、下書きを使えません。",
    needName: "下書きの名前を入力してください。",
    limit: (max) => `下書きは ${max} 件までです。不要なものを削除してください。`,
    saved: (name) => `下書きを保存しました：${name}`,
    emptyName: "下書きの名前は空にできません。",
    renamed: (name) => `名前を変更しました：${name}`,
    deleted: (name) => `下書きを削除しました：${name}`,
    restored: (name) => `下書きを元に戻しました：${name}`,
    tooLarge: "読み込み失敗：ファイルが 64 KB を超えています。StreetLab の設計ではありません。",
    unreadableFile: "読み込み失敗：このファイルを読めません。",
    importFailed: (reason) => `読み込み失敗：${reason}`,
    imported: (name) => `読み込みました：${name}。「元に戻す」で読み込み前に戻れます。`,
    undoDelete: (name) => `「${name}」の削除を取り消す`,
    blocked: "ブラウザーがサイトのデータを拒否しているため下書きは使えません。JSON の書き出しと読み込みは使えます。",
    corrupt: "保存された下書きを読めません。破損か、新しい版のデータの可能性があります。消去するまで上書きしません。",
    downloadRaw: "元データをダウンロード",
    cleared: "下書きのデータを消去しました。",
    confirmClear: "消去する（元に戻せません）",
    clear: "下書きのデータを消去",
    hidden: (n) => `読めない下書きが ${n} 件あります。そのまま残し、一覧には表示しません。`,
    empty: "下書きはまだありません。",
    list: "保存した下書き",
    newName: "新しい下書き名",
    confirm: "決定",
    cancel: "キャンセル",
    meta: (rowM, count) => `${rowM} m · ${count} 要素`,
    load: "読み込む",
    loadLabel: (name) => `下書きを読み込む：${name}`,
    loaded: (name) => `下書きを読み込みました：${name}。「元に戻す」で読み込み前に戻れます。`,
    baseline: "比較基準にする",
    baselineLabel: (name) => `比較基準にする：${name}`,
    baselineSet: (name) => `「${name}」を比較基準にしました。`,
    rename: "名前を変更",
    renameLabel: (name) => `下書きの名前を変更：${name}`,
    remove: "削除",
    removeLabel: (name) => `下書きを削除：${name}`,
    storageFull: "ブラウザーの保存容量がいっぱいで保存できませんでした。下書きを削除するか、JSON を書き出してください。",
    storageBlocked: "ブラウザーがサイトのデータ保存を許可していないため保存できませんでした。JSON を書き出してください。",
  },

  fileError: (e) => {
    switch (e.id) {
      case "tooLarge": return "ファイルが 64 KB を超えています。StreetLab の設計ではありません。";
      case "notJson": return "ファイルが JSON ではありません。";
      case "notDesign": return `StreetLab の設計ではありません：version ${e.version} と完全な design が必要です。`;
      case "name": return "設計名は 1〜80 文字にしてください。";
      case "rowWidth": return "道路幅員は 8〜40 m にしてください。";
      case "segmentCount": return "街路の要素は 1〜24 個にしてください。";
      case "kind": return `${e.at} 番目の要素の種類が分かりません。`;
      case "width": return `${e.at} 番目の要素の幅が数値ではありません。`;
      case "direction": return `${e.at} 番目の要素の通行方向が分かりません。`;
      case "segment": return `${e.at} 番目の要素の形式が正しくありません。`;
      case "range": return `${e.at} 番目（${ja.segments[e.kind].name}）の幅 ${e.widthM} m は、範囲 ${e.minM}〜${e.maxM} m の外です。`;
      case "noDirection": return `${e.at} 番目（${ja.segments[e.kind].name}）には通行方向がありませんが、ファイルで指定されています。`;
    }
  },

  card: {
    kicker: "STREETLAB · 人中心の街路断面ラボ",
    title: (name, rowM) => `${name}（${rowM} m）`,
    capacity: "推定輸送人数（双方向／片方向最大）",
    capacityValue: (total, peak) => `${total}／${peak} 人/時`,
    senior: "高齢者の横断時間（0.8 m/s）",
    seniorValue: (s, m) => `${s} 秒（${m} m）`,
    sidewalk: "歩道幅／サービス水準（左・右）",
    sidewalkValue: (m, left, right) => `${m} m · LOS ${left}・${right}`,
    compareTitle: "改善前後の比較",
    custom: "独自のモデル条件を使用。",
    footer: "輸送人数はモデル推定。LOS のしきい値：台湾道路容量マニュアル 2022 表 19.5。出典：github.com/kbs0830/StreetLab（docs/MODEL.md） · PINGWEI LI",
  },

  report: {
    severity: { error: "エラー", warn: "注意", info: "提案", pass: "適合" },
    kicker: "STREETLAB · 人中心の街路断面ラボ · PINGWEI LI",
    title: "街路断面の評価レポート",
    subtitle: (name, rowM, date) => `${name}（道路幅員 ${rowM} m） · 印刷日 ${date}`,
    before: "改善前",
    after: "改善後",
    sideTitle: (badge, name, rowM) => `${badge}：${name}（${rowM} m）`,
    leftToRight: (list) => `左から：${list}`,
    listJoin: "、",
    capacityHeading: "交通手段別の輸送人数（人/時、双方向）",
    mode: "交通手段",
    beforeWidth: "改善前の幅",
    beforeCapacity: "改善前の人数",
    afterWidth: "改善後の幅",
    afterCapacity: "改善後の人数",
    total: "合計",
    peak: "片方向の最大（PPHPD）",
    capacityNote: "輸送人数は規模を比べるための推定値です。基準値にはモデル仮定（未検証）を含みます。状態は「要素の基準値の出典」を参照。",
    crossingHeading: "歩行者の横断時間とサービス水準（LOS）",
    item: "項目",
    beforeShort: "改善前",
    afterShort: "改善後",
    maxCrossing: "一度に渡る最長距離",
    adult: (speed) => `一般の横断（${speed} m/s）`,
    senior: (speed) => `高齢者の横断（${speed} m/s、モデル仮定（未検証））`,
    seconds: (n) => `${n} 秒`,
    refuge: "中央の交通島",
    yes: "あり",
    no: "なし",
    sideRow: (side) => `${side === "left" ? "左" : "右"}側の歩行者空間（幅／有効幅／LOS）`,
    sideValue: (w, e, los) => `${w} m／${e} m／${los}`,
    demand: (n) => `ピーク時の歩行者需要（双方向）${n} 人/時（${UNVERIFIED}）。`,
    customParams: (p) =>
      `このレポートは独自のモデル条件を使っています：乗用車 ${p.carOccupancy} 人、バス毎時 ${p.busesPerHour} 本、1 台 ${p.busLoad} 人、バス停車の損失 ${p.busStopLossPct}%、ピーク時間係数 ${p.peakHourFactor}、側方余裕 ${p.shyDistanceM} m。共有リンクと QR コードには含まれません。`,
    diagnosticsHeading: (badge) => `確認結果と出典：${badge}`,
    noDiagnostics: "該当する確認規則はありません。",
    basis: (status, basis) => `根拠（${status}）：${basis}`,
    formulas: "計算式",
    formulaList: (shyM) => [
      "横断時間 = 一度に渡る最長距離 ÷ 歩行速度。",
      `歩行者流率 vp = その側の需要 ÷ ピーク時間係数 ÷ 60 ÷ 有効幅。有効幅 = 幅 − 2 × ${shyM} m（側方余裕、モデル仮定（未検証））。悪い方の水準を採用。`,
      "LOS のしきい値：台湾道路容量マニュアル 2022 表 19.5 水平歩道（商業地区）。",
      "輸送人数 = 要素ごとの基準値の合計。片方向の最大（PPHPD）は二方向の大きい方。",
    ],
    basesHeading: "要素の基準値の出典",
    baseLine: (name, note) => `${name}：${note}`,
    sourcesHeading: "参考資料",
    sources: [
      `${STANDARD}（2021-08-11 改正）`,
      `${CODE}（2022-02-10 全文。2024・2026 年の官報の改正と照合）`,
      `${MARKING}（2026-03-11 改正）`,
      `${HCM}第 18・19 章`,
      `${FIRE}（2013 年改正）`,
    ],
    sourcesNote: "一覧と二次資料は https://github.com/kbs0830/StreetLab の docs/MODEL.md を参照。",
    qrLabel: "この設計の共有リンクの QR コード",
    qrScan: "QR コードを読み取るとこの設計を復元できます",
    qrTooLong: "URL が長すぎて QR コードに入りません。下の URL を使ってください",
  },

  junction: {
    noRoad: "この断面には車道や路肩側の空間がないため、交差点を作れません。断面設計で車線を追加してください。",
    seconds: (v) => `${v} 秒`,
    extrapolated: "（外挿）",
    vehicles: { car: "乗用車", bus: "路線バス", truck: "大型貨物車" },
    vehicleSpecs: { car: "乗用車", bus: "路線バス（12.2 m）", truck: "大型貨物車（単車、9 m）" },
    noExtension: "張り出しなし",
    extension: (left, right) => `左側 ${left} m、右側 ${right} m 張り出し`,
    shapes: { cross: "十字路", t: "T 字路" },
    shapeOptions: { cross: "十字路", t: "T 字路" },
    title: (name, shape, radius, setback, vehicle) =>
      `${name}：${shape}、R ${radius} m、横断歩道の後退 ${setback} m、${vehicle}の右折`,
    planLabel: (title, longest, overlap) =>
      `交差点平面図。${title}。一度に渡る最長距離 ${longest}${
        overlap
          ? `、右折の軌跡は出口の横断歩道と ${overlap.crosswalk} m²、歩道と ${overlap.curb} m² 重なります`
          : ""
      }。数値は下の表を参照。`,
    walk: { before: "軌跡の範囲の手前", inside: "軌跡の範囲内", past: "軌跡の範囲を通過" },
    longest: "一度に渡る最長距離",
    stages: (list) => `区間 ${list}`,
    stageJoin: "＋",
    noIsland: "待てる交通島がない",
    clearance: "横断に要する時間（一般／高齢者）",
    pair: (a, b) => `${a}／${b}`,
    turnSpeed: "右左折の速度の目安",
    pathNote: (path, radius, limited) =>
      `軌跡半径 ${path}（縁石半径 ${radius} m）${limited ? "、車両の最小回転半径に到達" : ""}`,
    offTracking: "内輪差（この右折の最大値）",
    sweepCrosswalk: "出口の横断歩道との重なり",
    turnedNote: (deg) => `車の先端が横断歩道に達した時点で ${deg} 度旋回`,
    sweepCurb: "歩道へのはみ出し",
    curbNote: "この車両はこの軌跡では曲がれず、実際は他の車線を使います",
    intro:
      "現在の断面から作成：交差する道路も同じ断面で、右側通行です。下の道路から上向きに進入し、右下の角を右折します。縁石線は歩行者空間の内側、横断歩道の幅は 3 m。静的な幾何の模式図で、信号制御や詳細設計ではありません。",
    conditions: "交差点の条件",
    radius: "隅切りの半径",
    vehicle: "右折する車両",
    setback: "横断歩道の後退",
    setbackNote: "交差道路の縁石線からの距離。設置規則第 185 条は 3–5 m が原則",
    extensionLabel: "歩道の張り出し",
    extensionHelp: (note) => `縁石沿いの停車帯、バス停車帯、植樹帯だけを使います。${note}`,
    lpi: "歩行者先行青（LPI）",
    secondsUnit: "秒",
    lpiHelp: "同じ方向の車より先に歩行者が出る秒数",
    metresSpoken: (v) => `${v} メートル`,
    shape: "交差点の形",
    blindSpot: "死角の模式図を表示（モデル仮定（未検証）、視野の実測ではありません）",
    planRegion: "交差点平面図",
    tableRegion: (title: string) => `${title}の表`,
    noTurn: "交差点に向かう車線がないため、右折の軌跡は描きません。",
    radiusTable: "隅切り半径の比較（乗用車）",
    radiusHead: ["縁石半径", "最長横断", "12 m より短い分", "一般／高齢者の秒数", "速度の目安"],
    radiusNote:
      "短縮の秒数は高齢者の速度で計算。速度の式は二次資料（NCHRP Report 672 の簡略式、Oregon DOT 経由）。軌跡半径は縁石半径に車線中心までの距離を加えたもので、モデル仮定（未検証）。",
    setbackTable: (vehicle, radius) => `横断歩道の後退の比較（${vehicle}、R ${radius} m）`,
    setbackHead: ["後退", "最長横断", "横断歩道との重なり", "歩道へのはみ出し", "到達時の旋回角"],
    degrees: (v) => `${v} 度`,
    setbackTableNote: "重なる面積は後退で必ず減るわけではありません。車が向きを変えるほど運転者は横断歩道を正面に見ますが、これは幾何からの推論で視野の実測ではありません。",
    lpiTable: (s) => `歩行者先行青 ${s} 秒：車が動き出す時の歩行者の位置`,
    lpiHead: ["歩行者", "速度", "進んだ距離", "右折車との関係"],
    adult: "一般",
    senior: "高齢者",
    lpiNote: (span) =>
      `${span ? `右折車は出口の横断歩道のうち、出発側の縁石から ${span.from}〜${span.to} を通ります。` : ""}歩行者は右の角から出発します。模式であり、信号制御の設計ではありません。信号制御は姉妹プロジェクト SignalForge の範囲です。`,
    clearTable: "歩行者青点滅の時間",
    clearHead: ["区間", "長さ", "一般 1.0 m/s", "高齢者 0.8 m/s"],
    stage: (n) => `第 ${n} 区間`,
    wholeStage: "全幅",
    oneGo: "一度に渡る（交通島を含む）",
    clearNote: (twoStage) =>
      `${twoStage ? "交通島がある場合、設置規則第 231 条は路側から交通島までの広い方で計算し、歩行者は二段階で渡ります。" : "交通島がないため全幅で計算します。"}1.0 m/s は同条の一般値。0.8 m/s は児童の多い場所向けで、高齢者への適用はモデル仮定（未検証）。`,
    footnote: `車両寸法は${CODE}表 1.1。軌跡は単車の運動学モデルで、タイヤの滑り、運転の修正、車線の借用は含みません。式・制約・出典：`,
    period: "。",
    plan: {
      adultMark: "般",
      seniorMark: "高",
      crossingWidth: (m) => `縁石間 ${m} m`,
      setback: (m) => `後退 ${m} m`,
      legendFull: "帯：右折の軌跡、破線：右後輪、青点：先行した歩行者。模式図 · StreetLab · PINGWEI LI",
      legendCorner: "帯：軌跡、破線：右後輪、青点：歩行者",
    },
  },

  standards: {
    region: "照合する基準",
    heading: "照合する基準",
    intro: "同じ断面を他の国の幅員の要件と照らします。比べるのは車線、歩道、自転車道の幅だけで、上の台湾の確認は変わりません。",
    select: "基準",
    names: { tw: "台湾", jp: "日本", nl: "オランダ" },
    items: { lane: "車線", sidewalk: "歩道", cycle: "自転車道" },
    verdicts: { met: "適合", "not-met": "不適合", "not-comparable": "比較できない" },
    narrowest: (m) => `最も狭い箇所 ${m} m`,
    reasons: {
      meets: "必要な幅を満たします。",
      below: "必要な幅を下回ります。",
      absent: "断面にこの要素がありません。",
      "road-class": "下限は道路の区分で決まります。本ツールは区分を判定しません。",
      approval: "現地の制約がやむを得ず、所管機関が同意した場合に限り認められます。",
      volume: "歩行者の交通量で決まります：多い道路は 3.5 m、その他は 2 m。",
      exception: "地形の状況などやむを得ない場合に限り縮小できる幅です。",
      unverified: "オランダのこの値は確認できていないため比較しません。",
    },
    requirement: {
      tw: {
        lane: "快速道路 3.25 m 以上、主要・補助幹線 3 m 以上、生活道路 2.8 m 以上",
        sidewalk: "有効幅員 1.5 m 以上。道路幅 12 m 以下は 1.2 m 以上",
        cycle: "1.2 m 以上",
      },
      jp: {
        lane: "第 4 種の普通道路：第 1 級 3.25 m、第 2・3 級 3 m。小型道路 2.75 m",
        sidewalk: "歩行者の交通量が多い道路は 3.5 m 以上、その他は 2 m 以上",
        cycle: "自転車道は 2 m 以上。やむを得ない場合は 1.5 m まで",
      },
      nl: {
        lane: "未確認",
        sidewalk: "未確認",
        cycle: "自転車道の推奨最小幅 2.3 m（2 人並走）。推奨値で法令ではない",
      },
    },
    sources: {
      tw: { lane: `${STANDARD}第 11 条`, sidewalk: `${STANDARD}第 16 条`, cycle: `${STANDARD}第 11 条` },
      jp: { lane: "道路構造令 第 5 条", sidewalk: "道路構造令 第 11 条", cycle: "道路構造令 第 10 条" },
      nl: { lane: "", sidewalk: "", cycle: "CROW 公式サイトの記事 “CROW manual updates bike lane width recommendation”" },
    },
    requirementLabel: "要件",
    sourceLabel: "出典",
    openSource: "原文を開く",
    openSourceLabel: (source) => `原文を開く：${source}`,
    note: "幅は要素の幅で、施設を除いた有効幅員ではありません。CROW のマニュアルは有料で、本ツールは本文を読んでいません。",
  },
};
