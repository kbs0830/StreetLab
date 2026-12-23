import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { gotoApp } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const card = (page: Page) => page.getByRole("region", { name: "步行遮蔭與透水比例" });
const toggle = (page: Page) => page.getByRole("checkbox", { name: "顯示遮蔭範圍" });

async function exportSvg(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "匯出 SVG" }).click(),
  ]);
  return readFile(await file.path(), "utf8");
}

test("卡片顯示遮蔭率與透水比例，透水鋪面可切換", async ({ page }) => {
  await gotoApp(page, "/?w=10&s=sw:4,bf:1,ml:3,ms:2");
  await expect(card(page)).toContainText("25%");
  await expect(card(page)).toContainText("10%");
  await expect(card(page)).toContainText("模型假設（未查證）");
  await card(page).getByRole("checkbox", { name: "實體人行道採透水鋪面" }).check();
  await expect(card(page)).toContainText("50%");
});

test("沒有騎樓也沒有行道樹時提醒", async ({ page }) => {
  await gotoApp(page, "/?w=10&s=sw:4,ml:3,sw:3");
  await expect(page.getByText("人行空間缺乏遮蔭", { exact: true })).toBeVisible();
});

test("遮蔭疊圖預設關閉，匯出跟著畫面", async ({ page }) => {
  await gotoApp(page, "/?w=10&s=sw:4,bf:1,ml:3,ms:2");
  await expect(toggle(page)).not.toBeChecked();
  await expect(page.locator("[data-shade-overlay]")).toHaveCount(0);
  expect(await exportSvg(page)).not.toContain("data-shade-overlay");

  await toggle(page).check();
  await expect(page.locator("[data-shade-overlay]:visible")).toHaveCount(1);
  const svg = await exportSvg(page);
  expect(svg).toContain("data-shade-overlay");
  expect(svg).toContain("模型假設（未查證）");
  expect(svg).not.toContain("var(--");
});

for (const scheme of ["light", "dark"] as const) {
  test(`無障礙掃描：遮蔭卡片與疊圖（${scheme}）`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await gotoApp(page, "/?cmp=khh-20m-before&w=10&s=sw:4,bf:1,ml:3,ms:2");
    await toggle(page).check();
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
