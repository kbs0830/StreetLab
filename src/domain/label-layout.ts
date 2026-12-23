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
