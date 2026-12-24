import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { copyFile } from "node:fs/promises";
import { gotoApp } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** 24 段、80 字中文名稱加自訂基準：分享網址最長的情況之一 */
const LONG = (() => {
  const s = Array.from({ length: 24 }, (_, i) => (i % 2 ? "ml:3.25:u" : "bf:0.75")).join(",");
  const name = "高雄市博愛路人本改善方案".repeat(4);
  return `/?${new URLSearchParams({ w: "40", s, name, cmp: "custom", bw: "40", bs: s, bn: name })}`;
})();

const report = (page: Page) => page.locator("[data-print-report]");

async function openReport(page: Page) {
  await page.getByRole("button", { name: "列印／PDF 報告" }).click();
  await expect(report(page)).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  await expect(report(page)).toBeVisible();
}

async function savePdf(page: Page, name: string, outputPath: string) {
  const pdf = await page.pdf({ path: outputPath, preferCSSPageSize: true, printBackground: true });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  if (process.env.SHOT_DIR) await copyFile(outputPath, `${process.env.SHOT_DIR}/${name}.pdf`);
  return pdf;
}

test.describe("列印報告", () => {
  test("平常不在頁面上；列印時只剩報告，內容齊全", async ({ page }) => {
    await gotoApp(page, "/?preset=khh-20m-after&cmp=khh-20m-before");
    await expect(report(page)).toHaveCount(0);
    await openReport(page);

    await expect(page.getByRole("button", { name: "列印／PDF 報告" })).toBeHidden();
    await expect(report(page).getByRole("heading", { level: 1 })).toHaveText("街道斷面評估報告");
    await expect(report(page).getByRole("img", { name: /公尺/ })).toHaveCount(2);
    for (const heading of ["分運具運人容量", "行人過街時間", "診斷與出處", "計算公式", "文獻出處"]) {
      await expect(report(page).getByRole("heading", { name: new RegExp(heading) }).first()).toBeVisible();
    }
    await expect(report(page)).toContainText("本工具為教學與前期溝通用的簡化估算模型");
    await expect(report(page)).toContainText("模型假設（未查證）");
    const qr = report(page).getByRole("img", { name: /QR Code/ });
    await expect(qr).toBeVisible();
    await expect(report(page).locator(".report-footer .report-url")).toContainText("cmp=khh-20m-before");
  });

  test("深色模式下列印仍是淺色", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoApp(page);
    await page.getByRole("button", { name: "切換淺色或深色模式" }).click();
    await page.getByRole("button", { name: "切換淺色或深色模式" }).click();
    await page.getByRole("button", { name: "列印／PDF 報告" }).click();
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    const colors = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      return [body.backgroundColor, body.color];
    });
    expect(colors).toEqual(["rgb(255, 255, 255)", "rgb(26, 26, 26)"]);
  });

  test("匯出 A4 PDF（含最長網址）", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "PDF 與視窗寬度無關，跑一次就好");
    await gotoApp(page, "/?preset=khh-20m-after&cmp=khh-20m-before");
    await openReport(page);
    await savePdf(page, "report-default", info.outputPath("default.pdf"));

    await page.emulateMedia({ media: "screen" });
    await gotoApp(page, LONG);
    await openReport(page);
    await expect(report(page).getByRole("img", { name: /QR Code/ })).toBeVisible();
    await savePdf(page, "report-long", info.outputPath("long.pdf"));
  });

  test("網址放不進 QR Code 時改印網址", async ({ page }) => {
    const s = Array.from({ length: 24 }, () => "ml:3.25:u").join(",");
    const name = "路".repeat(80);
    await gotoApp(page, `/?${new URLSearchParams({ w: "40", s, name, cmp: "custom", bw: "40", bs: s, bn: name })}`);
    await openReport(page);
    await expect(report(page).getByRole("img", { name: /QR Code/ })).toHaveCount(0);
    await expect(report(page)).toContainText("網址太長");
  });

  test("無障礙掃描", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoApp(page, "/?preset=khh-20m-after&cmp=khh-20m-before");
    await openReport(page);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
