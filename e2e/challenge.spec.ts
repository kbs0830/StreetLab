import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { compareRegion, designName, expectSegments, gotoApp, urlParam, waitForApp } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const panel = (page: Page) => page.getByRole("region", { name: "挑戰模式" });
const library = (page: Page) => page.getByRole("region", { name: "案例庫" });
const PASS_12M = "/?w=12&s=sw:2,ml:3.5,sw:2&ch=lane12";

async function noOverflowAndNoViolations(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("開始挑戰寫入網址，且可以復原", async ({ page }) => {
  await gotoApp(page, "/?w=20&s=sw:2.5,ml:3");
  await panel(page).getByRole("button", { name: /路權改造挑戰/ }).click();
  await panel(page).getByRole("button", { name: "開始挑戰：12m 巷弄通學路" }).click();
  await expect.poll(() => urlParam(page, "ch")).toBe("lane12");
  await expectSegments(page, ["cz:2", "ml:4", "ml:4", "cz:2"]);
  await expect(panel(page).getByRole("status")).toContainText("進行中");
  await expect(panel(page)).toContainText("未通過：");

  await page.getByRole("button", { name: "復原" }).click();
  await expectSegments(page, ["sw:2.5", "ml:3"]);
  expect(urlParam(page, "ch")).toBe("lane12");
  await panel(page).getByRole("button", { name: "離開挑戰" }).click();
  await expect.poll(() => urlParam(page, "ch")).toBeNull();
});

test("成績由設計重新計算，重新整理後一致", async ({ page }) => {
  await gotoApp(page, PASS_12M);
  await expect(panel(page).getByRole("status")).toHaveText("全部通過 3／3");
  await page.reload();
  await waitForApp(page);
  await expect(panel(page).getByRole("status")).toHaveText("全部通過 3／3");
  await expect(panel(page).getByRole("button", { name: "複製挑戰連結" })).toBeVisible();
  await page.getByRole("button", { name: /^縮窄 汽機車車道/ }).click();
  await expect(panel(page).getByRole("status")).toContainText("進行中 2／3");
});

test("不認得的挑戰代號忽略", async ({ page }) => {
  await gotoApp(page, "/?ch=constructor");
  await expect(panel(page).getByRole("status")).toHaveCount(0);
});

test("挑戰中可匯出 PNG 圖卡", async ({ page }) => {
  await gotoApp(page, PASS_12M);
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "匯出 PNG 圖卡" }).click(),
  ]);
  const data = await readFile(await file.path());
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([2400, 1260]);
});

test("案例庫：篩選、標示非實測、前後對照", async ({ page }) => {
  await gotoApp(page);
  await expect(library(page).getByRole("listitem")).toHaveCount(0);
  await library(page).getByRole("button", { name: /^案例庫/ }).click();
  await library(page).getByRole("button", { name: "8–12 m 巷弄" }).click();
  await expect(library(page).getByRole("listitem")).toHaveCount(2);
  await expect(library(page).getByRole("listitem").first()).toContainText("示意斷面，非實測");

  await library(page).getByRole("button", { name: /12m 鄰里巷弄.*前後對照/ }).click();
  await expect(compareRegion(page)).toBeVisible();
  await expect(designName(page)).toHaveValue("12m 鄰里巷弄・改善後（示意斷面，非實測）");
  await expectSegments(page, ["sw:2", "bf:0.75", "ml:3.5", "cz:2", "bf:0.75", "sw:3"]);
  expect(urlParam(page, "bs")).toBe("cz:2,ml:4,ml:4,cz:2");
});

for (const scheme of ["light", "dark"] as const) {
  test(`無障礙掃描：案例庫與挑戰（${scheme}）`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await gotoApp(page, PASS_12M);
    await library(page).getByRole("button", { name: /^案例庫/ }).click();
    await panel(page).getByRole("button", { name: /路權改造挑戰/ }).click();
    await noOverflowAndNoViolations(page);
  });
}
