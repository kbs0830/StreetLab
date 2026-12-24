import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { gotoApp, urlParam } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const card = (page: Page) => page.getByRole("region", { name: "檢核規範基準" });
const item = (page: Page, id: string) => card(page).locator(`[data-check="${id}"]`);
const select = (page: Page) => card(page).getByRole("combobox", { name: "基準" });

test.describe("檢核規範基準", () => {
  test("預設台灣不寫進網址，切換後寫入並可切回", async ({ page }) => {
    await gotoApp(page, "/?preset=khh-20m-after");
    await expect(select(page)).toHaveValue("tw");
    expect(urlParam(page, "std")).toBeNull();
    await expect(item(page, "cycle")).toHaveAttribute("data-verdict", "met");

    await select(page).selectOption("nl");
    await expect.poll(() => urlParam(page, "std")).toBe("nl");
    await expect(item(page, "cycle")).toHaveAttribute("data-verdict", "not-met");
    await expect(item(page, "lane")).toHaveAttribute("data-verdict", "not-comparable");
    await expect(item(page, "lane").getByRole("link")).toHaveCount(0);

    await select(page).selectOption("tw");
    await expect.poll(() => urlParam(page, "std")).toBeNull();
  });

  test("網址指定日本；依道路區分的項目不給符合或不符合", async ({ page }) => {
    await gotoApp(page, "/?std=jp&w=20&s=sw:3,ml:3,ml:3,sw:3");
    await expect(select(page)).toHaveValue("jp");
    await expect(item(page, "lane")).toHaveAttribute("data-verdict", "not-comparable");
    await expect(item(page, "sidewalk")).toHaveAttribute("data-verdict", "not-comparable");
    await expect(item(page, "cycle")).toContainText("斷面沒有這個元件");
    await expect(item(page, "lane").getByRole("link")).toHaveAttribute(
      "href",
      "https://laws.e-gov.go.jp/law/345CO0000000320",
    );
  });

  test("不認得的值當作台灣", async ({ page }) => {
    await gotoApp(page, "/?std=constructor");
    await expect(select(page)).toHaveValue("tw");
  });

  test("axe 無違規、不水平捲動", async ({ page }) => {
    for (const std of ["tw", "jp", "nl"]) {
      await gotoApp(page, `/?std=${std}`);
      const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(result.violations).toEqual([]);
      const { scroll, client } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(client);
    }
  });
});
