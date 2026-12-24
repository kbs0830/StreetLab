import type { Dict } from "../i18n/zh";
import { buildDeltaTiles } from "./compare";
import { fitText } from "./fit-text";
import type { StreetDesign, StreetMetrics } from "./types";

export type CardTheme = "light" | "dark";

/** 與 globals.css 的 --svg-* 同步 */
const SVG_PALETTES: Record<CardTheme, Record<string, string>> = {
  light: {
    "var(--svg-bg)": "#fafaf8",
    "var(--svg-ink)": "#1a1a1a",
    "var(--svg-muted)": "#6b6b6b",
    "var(--svg-grid)": "#d8d4cc",
    "var(--svg-bldg)": "#ece8e0",
    "var(--svg-accent)": "#2d5a8e",
    "var(--svg-sidewalk)": "#e7e3da",
    "var(--svg-marked)": "#d9ead3",
    "var(--svg-arcade)": "#e2ddd2",
    "var(--svg-green)": "#cfe2c7",
    "var(--svg-bike)": "#dce8f4",
    "var(--svg-bus)": "#d0e1f2",
    "var(--svg-lrt)": "#d7e7e0",
    "var(--svg-curb)": "#dad6ce",
    "var(--svg-road)": "#c8c5be",
    "var(--svg-warn)": "#9a3412",
  },
  dark: {
    "var(--svg-bg)": "#141310",
    "var(--svg-ink)": "#eceae4",
    "var(--svg-muted)": "#9c9990",
    "var(--svg-grid)": "#302d27",
    "var(--svg-bldg)": "#1f1d18",
    "var(--svg-accent)": "#6295cc",
    "var(--svg-sidewalk)": "#292620",
    "var(--svg-marked)": "#1e3222",
    "var(--svg-arcade)": "#25221c",
    "var(--svg-green)": "#203424",
    "var(--svg-bike)": "#1b2d40",
    "var(--svg-bus)": "#1a2b3d",
    "var(--svg-lrt)": "#19312a",
    "var(--svg-curb)": "#2a2823",
    "var(--svg-road)": "#22211d",
    "var(--svg-warn)": "#fbbf24",
  },
};

/** 圖卡本身（斷面圖以外）的顏色，與 globals.css 的 --bg 等同步 */
const CARD_PALETTES = {
  light: {
    bg: "#fafaf8",
    surface: "#f0ede8",
    text: "#1a1a1a",
    muted: "#5f5f5a",
    border: "#e5e2dc",
    accent: "#2d5a8e",
    warn: "#9a3412",
  },
  dark: {
    bg: "#0f0f0d",
    surface: "#1a1916",
    text: "#eceae4",
    muted: "#a6a39a",
    border: "#2d2b26",
    accent: "#6295cc",
    warn: "#fbbf24",
  },
} as const satisfies Record<CardTheme, Record<string, string>>;

type CardPalette = (typeof CARD_PALETTES)[CardTheme];

/** 選取中元件標了 data-sel 的節點，匯出時還原成未選取的樣子 */
const UNSELECTED_ATTRS: Record<string, Record<string, string>> = {
  slab: { stroke: "var(--svg-grid)", "stroke-width": "0.8" },
  dim: { stroke: "var(--svg-muted)", "stroke-width": "0.9" },
  label: { fill: "var(--svg-ink)", "font-weight": "400" },
};

/** 拿掉只有在編輯畫面才有意義的東西：選取標示與透明按鈕 */
function stripEditorState(svg: SVGSVGElement): void {
  for (const node of svg.querySelectorAll("[data-export-ignore]")) node.remove();
  for (const node of svg.querySelectorAll("[data-sel]")) {
    const attrs = UNSELECTED_ATTRS[node.getAttribute("data-sel") ?? ""] ?? {};
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.removeAttribute("data-sel");
  }
  svg.setAttribute("role", "img");
  svg.removeAttribute("class");
}

/**
 * 將頁面中的 SVG 轉成獨立可攜式 SVG 字串（移除編輯狀態、把 CSS 變數替換為指定配色的色碼）
 */
function buildStandaloneSvg(svgEl: SVGSVGElement, theme: CardTheme): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  stripEditorState(clone);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(svgEl.viewBox.baseVal.width));
  clone.setAttribute("height", String(svgEl.viewBox.baseVal.height));
  let markup = new XMLSerializer().serializeToString(clone);
  for (const [token, hex] of Object.entries(SVG_PALETTES[theme])) {
    markup = markup.replaceAll(token, hex);
  }
  return markup;
}

export function downloadSvgFile(
  svgEl: SVGSVGElement,
  filename: string,
  theme: CardTheme,
): void {
  const svgStr = buildStandaloneSvg(svgEl, theme);
  const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function loadSvgImage(svgEl: SVGSVGElement, theme: CardTheme): Promise<HTMLImageElement> {
  const blob = new Blob([buildStandaloneSvg(svgEl, theme)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.addEventListener("load", () => resolve(), { once: true });
      img.addEventListener("error", () => reject(new Error("SVG image failed to load")), { once: true });
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const W = 1200;
const INNER_W = W - 112;
const SANS = "system-ui, -apple-system, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

function createCard(height: number, colors: CardPalette, { card }: Dict) {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  ctx.scale(scale, scale);

  // Background paper
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, height);
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, height - 40);

  ctx.fillStyle = colors.muted;
  ctx.font = `500 14px ${MONO}`;
  ctx.fillText(card.kicker, 56, 68);

  return { canvas, ctx };
}

/** 長名稱自動縮小並換行；lineY 依行數給各行基線 */
function drawFitted(
  ctx: CanvasRenderingContext2D,
  colors: CardPalette,
  text: string,
  sizes: readonly number[],
  lineY: (lines: number) => number[],
): void {
  const { size, lines } = fitText(text, INNER_W, sizes, 2, (value, px) => {
    ctx.font = `600 ${px}px ${SANS}`;
    return ctx.measureText(value).width;
  });
  ctx.fillStyle = colors.text;
  ctx.font = `600 ${size}px ${SANS}`;
  const ys = lineY(lines.length);
  lines.forEach((line, i) => ctx.fillText(line, 56, ys[i]!));
}

interface CardBox {
  label: string;
  value: string;
  detail?: string;
  color: string;
}

function drawBoxes(
  ctx: CanvasRenderingContext2D,
  colors: CardPalette,
  boxes: readonly CardBox[],
  top: number,
): void {
  const gap = boxes.length === 3 ? 28 : 16;
  const width = (INNER_W - gap * (boxes.length - 1)) / boxes.length;
  const height = boxes.some((box) => box.detail) ? 112 : 88;

  boxes.forEach((box, idx) => {
    const bx = 56 + idx * (width + gap);
    ctx.fillStyle = colors.surface;
    ctx.fillRect(bx, top, width, height);
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, top, width, height);

    ctx.fillStyle = colors.muted;
    ctx.font = `400 13px ${SANS}`;
    ctx.fillText(box.label, bx + 18, top + 30, width - 36);

    ctx.fillStyle = box.color;
    ctx.font = `600 22px ${MONO}`;
    ctx.fillText(box.value, bx + 18, top + 64, width - 36);

    if (box.detail) {
      ctx.fillStyle = colors.muted;
      ctx.font = `400 13px ${MONO}`;
      ctx.fillText(box.detail, bx + 18, top + 92, width - 36);
    }
  });
}

interface CardOptions {
  filename: string;
  theme: CardTheme;
  /** 進階參數被改過時，圖卡要註明數字不是預設條件算的 */
  customParams: boolean;
  dict: Dict;
  /** 右上角的一行附註，例如挑戰成績 */
  note?: string | undefined;
}

function saveCard(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  footerY: number,
  { filename, theme, customParams, note, dict }: CardOptions,
): void {
  if (note) {
    ctx.fillStyle = CARD_PALETTES[theme].accent;
    ctx.font = `500 14px ${SANS}`;
    ctx.textAlign = "right";
    ctx.fillText(note, W - 56, 68, INNER_W - 340);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = CARD_PALETTES[theme].muted;
  ctx.font = `400 12px ${MONO}`;
  const lines = [
    `${customParams ? dict.card.custom : ""}${dict.card.footer}`,
    dict.disclaimer,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 56, footerY + i * 17, INNER_W));

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = filename;
  a.click();
}

interface CardSide {
  svgEl: SVGSVGElement;
  design: StreetDesign;
  metrics: StreetMetrics;
}

/**
 * 在瀏覽器端將斷面 SVG 與關鍵運輸指標合成 2× 高解析 PNG 分享圖卡
 */
export async function downloadPngShareCard(
  { svgEl, design, metrics }: CardSide,
  options: CardOptions,
): Promise<void> {
  const colors = CARD_PALETTES[options.theme];
  const { card, locale } = options.dict;
  const img = await loadSvgImage(svgEl, options.theme);
  const { canvas, ctx } = createCard(630, colors, options.dict);

  drawFitted(ctx, colors, card.title(design.name, design.rowWidthM), [30, 26, 22, 18], (lines) =>
    lines === 1 ? [112] : [100, 128],
  );

  // Cross-section SVG：標註錯開到第三層時圖會變高，等比縮進固定的框
  const fit = Math.min(INNER_W / img.width, 313 / img.height);
  const imgW = img.width * fit;
  ctx.drawImage(img, 56 + (INNER_W - imgW) / 2, 144, imgW, img.height * fit);

  drawBoxes(
    ctx,
    colors,
    [
      {
        label: card.capacity,
        value: card.capacityValue(
          metrics.capacityPph.total.toLocaleString(locale),
          metrics.peakDirectionPphpd.toLocaleString(locale),
        ),
        color: colors.accent,
      },
      {
        label: card.senior,
        value: card.seniorValue(metrics.crossingTimeSeniorS, metrics.maxContinuousCrossingM),
        color: colors.text,
      },
      {
        label: card.sidewalk,
        value: card.sidewalkValue(
          metrics.physicalSidewalkWidthM.toFixed(2),
          metrics.sides.left.los,
          metrics.sides.right.los,
        ),
        color: colors.text,
      },
    ],
    468,
  );

  saveCard(canvas, ctx, 578, options);
}

/** 前後對照版圖卡：兩張斷面上下排列，加上四個變化量 */
export async function downloadPngCompareCard(
  before: CardSide,
  after: CardSide,
  options: CardOptions,
): Promise<void> {
  const colors = CARD_PALETTES[options.theme];
  const sides = await Promise.all(
    [
      { ...before, badge: "BEFORE" },
      { ...after, badge: "AFTER" },
    ].map(async (side) => ({ ...side, img: await loadSvgImage(side.svgEl, options.theme) })),
  );

  const nameBlockH = 66;
  const { placed, bottom } = sides.reduce<{
    placed: ((typeof sides)[number] & { top: number; imgH: number })[];
    bottom: number;
  }>(
    (acc, side) => {
      const imgH = Math.round((INNER_W * side.img.height) / side.img.width);
      acc.placed.push({ ...side, top: acc.bottom, imgH });
      return { placed: acc.placed, bottom: acc.bottom + nameBlockH + imgH + 16 };
    },
    { placed: [], bottom: 136 },
  );
  const height = bottom + 112 + 76;
  const { canvas, ctx } = createCard(height, colors, options.dict);

  ctx.fillStyle = colors.text;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(options.dict.card.compareTitle, 56, 112);

  for (const side of placed) {
    drawFitted(
      ctx,
      colors,
      `${side.badge} · ${options.dict.card.title(side.design.name, side.design.rowWidthM)}`,
      [20, 18, 16],
      (lines) => (lines === 1 ? [side.top + 48] : [side.top + 28, side.top + 52]),
    );
    ctx.drawImage(side.img, 56, side.top + nameBlockH, INNER_W, side.imgH);
  }

  drawBoxes(
    ctx,
    colors,
    buildDeltaTiles(before.metrics, after.metrics, options.dict).map((tile) => ({
      label: tile.label,
      value: tile.value,
      detail: tile.detail,
      color: tile.improved ? colors.accent : colors.warn,
    })),
    bottom,
  );

  saveCard(canvas, ctx, height - 48, options);
}
