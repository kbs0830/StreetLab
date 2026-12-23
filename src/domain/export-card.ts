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

/**
 * 將頁面中的 SVG 轉成獨立可攜式 SVG 字串（把 CSS 變數替換為具體淺色工程圖色票）
 */
export function buildStandaloneSvg(svgEl: SVGSVGElement): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "960");
  clone.setAttribute("height", "276");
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

/**
 * 在瀏覽器端將斷面 SVG 與關鍵運輸指標合成 2× 高解析 PNG 分享圖卡
 */
export async function downloadPngShareCard(
  svgEl: SVGSVGElement,
  design: StreetDesign,
  metrics: StreetMetrics,
  filename: string,
): Promise<void> {
  const svgStr = buildStandaloneSvg(svgEl);
  const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.addEventListener("load", () => resolve(), { once: true });
      img.addEventListener("error", () => reject(new Error("SVG 圖片載入失敗")), { once: true });
      img.src = svgUrl;
    });

    const W = 1200;
    const H = 630;
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("無法建立 2D 畫布");

    ctx.scale(scale, scale);

    // Background paper
    ctx.fillStyle = "#fafaf8";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#e5e2dc";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Header
    ctx.fillStyle = "#6b6b6b";
    ctx.font = "500 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("STREETLAB · 台灣人本街道斷面實驗室", 56, 68);

    ctx.fillStyle = "#1a1a1a";
    ctx.font = "600 30px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${design.name}（${design.rowWidthM} m）`, 56, 112, W - 112);

    // Cross-section SVG
    ctx.drawImage(img, 56, 144, 1088, 299);

    // 3 Metric boxes
    const boxes = [
      {
        label: "估算單向運人量（PPHPD）",
        value: `${metrics.capacityPphpd.total.toLocaleString()} 人／時`,
        accent: true,
      },
      {
        label: "高齡者過街秒數（0.8 m/s）",
        value: `${metrics.crossingTimeSeniorS} 秒（${metrics.maxContinuousCrossingM} m）`,
        accent: false,
      },
      {
        label: "實體人行道／服務水準",
        value: `${metrics.physicalSidewalkWidthM.toFixed(2)} m · LOS ${metrics.pedestrianLos}`,
        accent: false,
      },
    ];

    boxes.forEach((box, idx) => {
      const bx = 56 + idx * 372;
      const by = 468;
      ctx.fillStyle = "#f0ede8";
      ctx.fillRect(bx, by, 344, 88);
      ctx.strokeStyle = "#e5e2dc";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 344, 88);

      ctx.fillStyle = "#6b6b6b";
      ctx.font = "400 13px system-ui, -apple-system, sans-serif";
      ctx.fillText(box.label, bx + 18, by + 30);

      ctx.fillStyle = box.accent ? "#2d5a8e" : "#1a1a1a";
      ctx.font = "600 22px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(box.value, bx + 18, by + 64);
    });

    // Footer attribution
    ctx.fillStyle = "#6b6b6b";
    ctx.font = "400 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      "估算模型與法規假設詳見 github.com/kbs0830/StreetLab · PINGWEI LI",
      56,
      588,
    );

    const pngUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = filename;
    a.click();
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
