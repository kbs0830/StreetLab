import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { compareRegion, gotoApp } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}（${v.impact}）${n.target.join(" ")}\n${n.failureSummary}`),
  );
  expect(report).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`無障礙掃描（${scheme === "light" ? "淺色" : "深色"}）`, () => {
    test.beforeEach(async ({ page }) => {
      // 關掉轉場，避免掃到漸變中的顏色
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    });

    test("預設畫面", async ({ page }) => {
      await gotoApp(page);
      await expectNoViolations(page);
    });

    test("無效網址提示", async ({ page }) => {
      await gotoApp(page, "/?w=abc&s=zz");
      await expect(page.getByText("網址中的斷面參數格式無效")).toBeVisible();
      await expectNoViolations(page);
    });

    test("前後對照模式", async ({ page }) => {
      await gotoApp(page, "/?cmp=khh-20m-before");
      const region = compareRegion(page);
      await expect(region).toBeVisible();
      await expectNoViolations(page);

      // 若窄螢幕以分頁呈現，每個分頁都要掃
      for (const tab of await region.getByRole("tab").all()) {
        if (!(await tab.isVisible())) continue;
        await tab.click();
        await expectNoViolations(page);
      }
    });

    test("元件庫展開", async ({ page }) => {
      await gotoApp(page);
      await page.getByRole("button", { name: "+ 新增街道元件" }).click();
      await expect(page.getByRole("button", { name: "收合元件庫" })).toBeVisible();
      await expectNoViolations(page);
    });

    test("出處說明視窗開啟", async ({ page }) => {
      await gotoApp(page);
      await page.getByRole("button", { name: "法規出處與模型假設" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoViolations(page);
    });
  });
}
