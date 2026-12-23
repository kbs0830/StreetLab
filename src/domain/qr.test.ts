import { describe, expect, it } from "vitest";
import { encodeQr } from "./qr";

/** 由 path 還原深色格子 */
function modules(path: string) {
  return new Set([...path.matchAll(/M(\d+) (\d+)h1/g)].map((m) => `${m[1]},${m[2]}`));
}

describe("encodeQr", () => {
  it("draws the three finder patterns inside a 4-module quiet zone", () => {
    const qr = encodeQr("https://street.kbs0830.com/?w=20")!;
    const dark = modules(qr.path);
    const count = qr.size - 8;
    expect((count - 17) % 4).toBe(0);
    for (const [x, y] of [
      [4, 4],
      [4 + count - 7, 4],
      [4, 4 + count - 7],
    ] as const) {
      for (let i = 0; i < 7; i += 1) {
        expect(dark.has(`${x + i},${y}`)).toBe(true);
        expect(dark.has(`${x},${y + i}`)).toBe(true);
      }
      expect(dark.has(`${x + 1},${y + 1}`)).toBe(false);
      expect(dark.has(`${x + 3},${y + 3}`)).toBe(true);
    }
    expect([...dark].every((key) => key.split(",").every((n) => Number(n) >= 4 && Number(n) < 4 + count))).toBe(true);
  });

  it("holds a long share URL", () => {
    const url = `https://street.kbs0830.com/?s=${"ml%3A3.25%3Au%2C".repeat(24)}&name=${"%E9%AB%98".repeat(30)}`;
    expect(encodeQr(url)).not.toBeNull();
  });

  it("returns null for text that does not fit or is not ASCII", () => {
    expect(encodeQr("a".repeat(1800))).toBeNull();
    expect(encodeQr("a".repeat(5000))).toBeNull();
    expect(encodeQr("https://例子.tw")).toBeNull();
    expect(encodeQr("")).toBeNull();
  });
});
