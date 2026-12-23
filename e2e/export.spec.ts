import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { gotoApp } from "./helpers";

async function download(page: Page, button: string) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: button }).click(),
  ]);
  return { name: file.suggestedFilename(), data: await readFile(await file.path()) };
}

test.describe("匯出", () => {
  test("下載 SVG", async ({ page }) => {
    await gotoApp(page);
    const { name, data } = await download(page, "匯出 SVG");
    expect(name).toBe("streetlab-20m.svg");
    const svg = data.toString("utf8");
    expect(svg).toMatch(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).not.toContain("var(--");
  });

  test("下載 PNG 圖卡", async ({ page }) => {
    await gotoApp(page);
    const { name, data } = await download(page, "匯出 PNG 圖卡");
    expect(name).toBe("streetlab-20m.png");
    expect(data.subarray(1, 4).toString("ascii")).toBe("PNG");
    // IHDR：寬高為 2 倍的 1200×630
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([2400, 1260]);
  });

  test("對照模式的 PNG 圖卡含前後兩張斷面（高度比單張版高）", async ({ page }) => {
    await gotoApp(page, "/?cmp=khh-20m-before");
    const { data } = await download(page, "匯出 PNG 圖卡");
    expect(data.readUInt32BE(16)).toBe(2400);
    expect(data.readUInt32BE(20)).toBeGreaterThan(1260);
  });
});
