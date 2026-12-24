import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { editor, gotoApp, urlParam, waitForApp } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const plan = (page: Page) => page.getByRole("img", { name: /^路口平面圖/ }).filter({ visible: true });
const stats = (page: Page) => page.getByRole("region", { name: "路口平面圖" });

async function openJunction(page: Page, path = "/?view=junction") {
  await page.goto(path);
  await expect(plan(page)).toBeVisible();
  // 伺服器輸出的控制項在 React 接手前沒有作用
  await expect
    .poll(() =>
      tab(page, "路口安全檢視").evaluate((el) =>
        Object.keys(el).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
}

test.describe("路口安全檢視", () => {
  test("分頁可用方向鍵切換，狀態寫進網址", async ({ page }) => {
    await gotoApp(page);
    await expect(tab(page, "斷面設計")).toHaveAttribute("aria-selected", "true");

    await tab(page, "斷面設計").focus();
    await page.keyboard.press("ArrowRight");
    await expect(tab(page, "路口安全檢視")).toBeFocused();
    await expect(plan(page)).toBeVisible();
    await expect.poll(() => urlParam(page, "view")).toBe("junction");

    await page.keyboard.press("ArrowLeft");
    await expect(editor(page)).toBeVisible();
    await expect.poll(() => urlParam(page, "view")).toBeNull();
  });

  test("改了斷面寬度，路口頁跟著變", async ({ page }) => {
    await gotoApp(page);
    await tab(page, "路口安全檢視").click();
    const before = await plan(page).getAttribute("aria-label");

    await tab(page, "斷面設計").click();
    await waitForApp(page);
    await page.getByRole("button", { name: /^加寬 汽機車車道/ }).first().click();
    await tab(page, "路口安全檢視").click();
    await expect(plan(page)).not.toHaveAttribute("aria-label", before!);
  });

  test("控制項寫進網址，回到預設值就拿掉", async ({ page }) => {
    await openJunction(page);
    await page.getByRole("radio", { name: "12 m" }).check();
    await expect.poll(() => urlParam(page, "jr")).toBe("12");
    await page.getByRole("radio", { name: "市區公車" }).check();
    await expect.poll(() => urlParam(page, "jv")).toBe("bus");
    await page.getByRole("slider", { name: "行穿線退縮" }).focus();
    await page.keyboard.press("Home");
    await expect.poll(() => urlParam(page, "js")).toBe("0");
    await expect(plan(page)).toHaveAttribute("aria-label", /R 12 m、行穿線退縮 0 m、市區公車/);

    await page.getByRole("radio", { name: "5 m", exact: true }).check();
    await expect.poll(() => urlParam(page, "jr")).toBeNull();
  });

  test("無效參數退回預設", async ({ page }) => {
    await openJunction(page, "/?view=junction&jr=99&js=-3&jv=constructor&jl=abc&jt=x");
    await expect(plan(page)).toHaveAttribute(
      "aria-label",
      /十字路口，R 5 m、行穿線退縮 3 m、小客車右轉/,
    );
    await expect(page.getByRole("slider", { name: "行人早開（LPI）" })).toHaveValue("5");
  });

  test("不認得的 view 顯示斷面頁", async ({ page }) => {
    await gotoApp(page, "/?view=plan");
    await expect(tab(page, "斷面設計")).toHaveAttribute("aria-selected", "true");
  });

  test("有庇護島時分兩段計算", async ({ page }) => {
    await openJunction(page, "/?view=junction&w=20&s=sw:3,ml:3,ri:2,ml:3,sw:3");
    const table = page.getByRole("region", { name: "清道時間（行人閃光時間）" });
    await expect(table.getByRole("rowheader", { name: "第 2 段" })).toBeVisible();
    await expect(table.getByRole("rowheader", { name: "一次走完（含庇護島）" })).toBeVisible();
    await expect(stats(page).getByText(/^分段/)).toBeVisible();
  });

  test("匯出的 SVG 可以單獨開啟，顏色都已換成色碼", async ({ page }) => {
    await openJunction(page);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "匯出 SVG" }).click(),
    ]);
    expect(file.suggestedFilename()).toBe("streetlab-20m-junction.svg");
    const path = test.info().outputPath("junction.svg");
    await file.saveAs(path);
    const svg = await readFile(path, "utf8");
    expect(svg).toMatch(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).not.toContain("var(--");

    await page.goto(`file://${path.replaceAll("\\", "/")}`);
    await expect(page.locator("svg [data-swept]")).toHaveCount(1);
    await expect(page.locator("parsererror")).toHaveCount(0);
  });

  test("沒有水平捲動", async ({ page }) => {
    await openJunction(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`無障礙掃描（${scheme}）`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await openJunction(page, "/?view=junction&jb=1&jv=truck");
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" "))}`)).toEqual(
        [],
      );
    });
  }
});

test("伺服器不計算路口平面圖，避免超過 Workers 的 CPU 上限", async ({ request }) => {
  const html = await (await request.get("/?view=junction&jv=bus")).text();
  expect(html).toContain("路口安全檢視");
  expect(html).not.toContain("streetlab-junction-svg");
});
