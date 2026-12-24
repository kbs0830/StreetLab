interface LabelBox {
  center: number;
  width: number;
}

const LABEL_GAP = 3;

/**
 * 相鄰標註太擠時往下錯開：由左到右，每個標註放進第一個不會重疊的層。
 * 全部層都放不下時回 null（不畫，寬度仍可從編輯卡片與朗讀文字取得）。
 */
export function staggerLabels(boxes: readonly LabelBox[], maxLevels: number): (number | null)[] {
  const levelEnds = Array.from({ length: maxLevels }, () => Number.NEGATIVE_INFINITY);
  return boxes.map(({ center, width }) => {
    const start = center - width / 2;
    const level = levelEnds.findIndex((end) => start >= end + LABEL_GAP);
    if (level === -1) return null;
    levelEnds[level] = center + width / 2;
    return level;
  });
}

/** 拉丁字母的平均字寬（相對字級），寧可高估 */
const LATIN_EM = 0.6;

/**
 * 元件名稱在剖面圖上的寫法：全名橫排 → 簡稱橫排 → 簡稱直排。
 * 中日文直排是一字一行；拉丁字母拆成單字母難以閱讀，改成整個字轉 90 度。
 * 連一個字寬都放不下時回空陣列。
 */
export function fitSegmentName(
  name: { name: string; short: string },
  widthPx: number,
  fontSize: number,
): { lines: string[]; rotated: boolean } {
  const latin = /^[\x20-\x7e]+$/.test(name.short);
  const em = latin ? LATIN_EM : 1;
  const room = widthPx - LABEL_GAP;
  for (const text of [name.name, name.short]) {
    if (text.length * em * fontSize <= room) return { lines: [text], rotated: false };
  }
  if (widthPx < fontSize) return { lines: [], rotated: false };
  return latin ? { lines: [name.short], rotated: true } : { lines: [...name.short], rotated: false };
}
