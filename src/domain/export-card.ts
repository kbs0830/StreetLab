import { buildDeltaTiles } from "./compare";
import { fitText } from "./fit-text";
import type { StreetDesign, StreetMetrics } from "./types";

const LIGHT_SVG_VARS: Record<string, string> = {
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
};

/** 選取中元件標了 data-sel 的節點，匯出時還原成未選取的樣子 */
const UNSELECTED_ATTRS: Record<string, Record<string, string>> = {
  slab: { stroke: "var(--svg-grid)", "stroke-width": "0.8" },
  dim: { stroke: "var(--svg-muted)", "stroke-width": "0.9" },
  label: { fill: "var(--svg-ink)", "font-weight": "400" },
};

function stripSelection(svg: SVGSVGElement): void {
  for (const node of svg.querySelectorAll("[data-sel]")) {
    const attrs = UNSELECTED_ATTRS[node.getAttribute("data-sel") ?? ""];
    if (!attrs) {
      node.remove();
      continue;
    }
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  }
}

/**
 * 將頁面中的 SVG 轉成獨立可攜式 SVG 字串（移除選取標示、把 CSS 變數替換為具體淺色工程圖色票）
 */
function buildStandaloneSvg(svgEl: SVGSVGElement): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  stripSelection(clone);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(svgEl.viewBox.baseVal.width));
  clone.setAttribute("height", String(svgEl.viewBox.baseVal.height));
  let markup = new XMLSerializer().serializeToString(clone);
  for (const [token, hex] of Object.entries(LIGHT_SVG_VARS)) {
    markup = markup.replaceAll(token, hex);
  }
  return markup;
}

export function downloadSvgFile(svgEl: SVGSVGElement, filename: string): void {
  const svgStr = buildStandaloneSvg(svgEl);
  const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function loadSvgImage(svgEl: SVGSVGElement): Promise<HTMLImageElement> {
  const blob = new Blob([buildStandaloneSvg(svgEl)], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.addEventListener("load", () => resolve(), { once: true });
      img.addEventListener("error", () => reject(new Error("SVG 圖片載入失敗")), { once: true });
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

function createCard(height: number) {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("無法建立 2D 畫布");

  ctx.scale(scale, scale);

  // Background paper
  ctx.fillStyle = "#fafaf8";
  ctx.fillRect(0, 0, W, height);
  ctx.strokeStyle = "#e5e2dc";
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, height - 40);

  ctx.fillStyle = "#6b6b6b";
  ctx.font = `500 14px ${MONO}`;
  ctx.fillText("STREETLAB · 台灣人本街道斷面實驗室", 56, 68);

  return { canvas, ctx };
}

/** 長名稱自動縮小並換行；lineY 依行數給各行基線 */
function drawFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  sizes: readonly number[],
  lineY: (lines: number) => number[],
): void {
  const { size, lines } = fitText(text, INNER_W, sizes, 2, (value, px) => {
    ctx.font = `600 ${px}px ${SANS}`;
    return ctx.measureText(value).width;
  });
  ctx.fillStyle = "#1a1a1a";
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
  boxes: readonly CardBox[],
  top: number,
): void {
  const gap = boxes.length === 3 ? 28 : 16;
  const width = (INNER_W - gap * (boxes.length - 1)) / boxes.length;
  const height = boxes.some((box) => box.detail) ? 112 : 88;

  boxes.forEach((box, idx) => {
    const bx = 56 + idx * (width + gap);
    ctx.fillStyle = "#f0ede8";
    ctx.fillRect(bx, top, width, height);
    ctx.strokeStyle = "#e5e2dc";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, top, width, height);

    ctx.fillStyle = "#6b6b6b";
    ctx.font = `400 13px ${SANS}`;
    ctx.fillText(box.label, bx + 18, top + 30, width - 36);

    ctx.fillStyle = box.color;
    ctx.font = `600 22px ${MONO}`;
    ctx.fillText(box.value, bx + 18, top + 64, width - 36);

    if (box.detail) {
      ctx.fillStyle = "#6b6b6b";
      ctx.font = `400 13px ${MONO}`;
      ctx.fillText(box.detail, bx + 18, top + 92, width - 36);
    }
  });
}

function saveCard(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  footerY: number,
  filename: string,
): void {
  ctx.fillStyle = "#6b6b6b";
  ctx.font = `400 12px ${MONO}`;
  ctx.fillText(
    "運人量為模型估算；LOS 門檻：2022 年臺灣公路容量手冊表 19.5。出處詳見 github.com/kbs0830/StreetLab（docs/MODEL.md） · PINGWEI LI",
    56,
    footerY,
  );

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = filename;
  a.click();
}

/**
 * 在瀏覽器端將斷面 SVG 與關鍵運輸指標合成 2× 高解析 PNG 分享圖卡
 */
export async function downloadPngShareCard(
  svgEl: SVGSVGElement,
  design: StreetDesign,
  metrics: StreetMetrics,
  filename: string,
): Promise<void> {
  const img = await loadSvgImage(svgEl);
  const { canvas, ctx } = createCard(630);

  drawFitted(ctx, `${design.name}（${design.rowWidthM} m）`, [30, 26, 22, 18], (lines) =>
    lines === 1 ? [112] : [100, 128],
  );

  // Cross-section SVG
  ctx.drawImage(img, 56, 144, INNER_W, 299);

  drawBoxes(
    ctx,
    [
      {
        label: "估算運人量（雙向合計）",
        value: `${metrics.capacityPphpd.total.toLocaleString("en-US")} 人／時`,
        color: "#2d5a8e",
      },
      {
        label: "高齡者過街秒數（0.8 m/s）",
        value: `${metrics.crossingTimeSeniorS} 秒（${metrics.maxContinuousCrossingM} m）`,
        color: "#1a1a1a",
      },
      {
        label: "實體人行道／服務水準",
        value: `${metrics.physicalSidewalkWidthM.toFixed(2)} m · LOS ${metrics.pedestrianLos}`,
        color: "#1a1a1a",
      },
    ],
    468,
  );

  saveCard(canvas, ctx, 588, filename);
}

interface CompareSide {
  svgEl: SVGSVGElement;
  design: StreetDesign;
  metrics: StreetMetrics;
}

/** 前後對照版圖卡：兩張斷面上下排列，加上四個變化量 */
export async function downloadPngCompareCard(
  before: CompareSide,
  after: CompareSide,
  filename: string,
): Promise<void> {
  const sides = await Promise.all(
    [
      { ...before, badge: "BEFORE" },
      { ...after, badge: "AFTER" },
    ].map(async (side) => ({ ...side, img: await loadSvgImage(side.svgEl) })),
  );

  const imgH = Math.round((INNER_W * sides[0]!.img.height) / sides[0]!.img.width);
  const nameBlockH = 66;
  const sectionH = nameBlockH + imgH + 16;
  const boxTop = 136 + sectionH * 2;
  const height = boxTop + 112 + 66;
  const { canvas, ctx } = createCard(height);

  ctx.fillStyle = "#1a1a1a";
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText("改善前後對照 · Before / After", 56, 112);

  sides.forEach((side, idx) => {
    const top = 136 + idx * sectionH;
    drawFitted(
      ctx,
      `${side.badge} · ${side.design.name}（${side.design.rowWidthM} m）`,
      [20, 18, 16],
      (lines) => (lines === 1 ? [top + 48] : [top + 28, top + 52]),
    );
    ctx.drawImage(side.img, 56, top + nameBlockH, INNER_W, imgH);
  });

  drawBoxes(
    ctx,
    buildDeltaTiles(before.metrics, after.metrics).map((tile) => ({
      label: tile.label,
      value: tile.value,
      detail: tile.detail,
      color: tile.improved ? "#2d5a8e" : "#9a3412",
    })),
    boxTop,
  );

  saveCard(canvas, ctx, height - 34, filename);
}
