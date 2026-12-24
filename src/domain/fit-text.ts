/**
 * 把文字塞進固定寬度：依序嘗試字級，第一個字級限一行，其餘最多 maxLines 行；
 * 全部放不下才以最小字級截斷加刪節號。measure 由呼叫端提供（畫布或測試替身）。
 */
export function fitText(
  text: string,
  maxWidth: number,
  sizes: readonly number[],
  maxLines: number,
  measure: (text: string, size: number) => number,
): { size: number; lines: string[] } {
  const wrap = (size: number): string[] => {
    const lines: string[] = [];
    let line = "";
    // 拉丁單字整個換行；單字本身比一行寬才逐字拆
    for (const word of text.match(/[!-~]+ *|[\s\S]/gu) ?? []) {
      const parts = measure(word, size) > maxWidth ? [...word] : [word];
      for (const part of parts) {
        if (line && measure(line + part, size) > maxWidth) {
          lines.push(line);
          line = part;
        } else {
          line += part;
        }
      }
    }
    lines.push(line);
    return lines;
  };

  for (const [i, size] of sizes.entries()) {
    const lines = wrap(size);
    if (lines.length <= (i === 0 ? 1 : maxLines)) return { size, lines };
  }

  const size = sizes[sizes.length - 1]!;
  const lines = wrap(size).slice(0, maxLines);
  let last = [...(lines[lines.length - 1] ?? "")];
  while (last.length > 0 && measure(`${last.join("")}…`, size) > maxWidth) {
    last = last.slice(0, -1);
  }
  lines[lines.length - 1] = `${last.join("")}…`;
  return { size, lines };
}
