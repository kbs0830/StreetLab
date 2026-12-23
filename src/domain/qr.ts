import qrcode from "qrcode-generator";

/** 版本 30（137 格）以上印在 A4 角落時每格小於 0.3 mm，手機不容易掃 */
const MAX_MODULES = 17 + 4 * 30;
/** 規格要求的留白格數 */
const QUIET = 4;

export interface QrPath {
  /** viewBox 邊長（含四周留白），單位是格 */
  size: number;
  /** 深色格子的 SVG path */
  path: string;
}

/**
 * 把分享網址編成 QR Code 的向量路徑；放不下時回 null，呼叫端改印網址文字。
 * 網址經過 URLSearchParams 編碼後只有 ASCII；其他字元不處理。
 */
export function encodeQr(text: string): QrPath | null {
  if (!/^[\x21-\x7E]+$/.test(text)) return null;
  // 先用較耐污損的 M 級，放不下再退到 L
  for (const level of ["M", "L"] as const) {
    const qr = qrcode(0, level);
    qr.addData(text);
    try {
      qr.make();
    } catch {
      continue;
    }
    const count = qr.getModuleCount();
    if (count > MAX_MODULES) continue;
    let path = "";
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) path += `M${col + QUIET} ${row + QUIET}h1v1h-1z`;
      }
    }
    return { size: count + QUIET * 2, path };
  }
  return null;
}
