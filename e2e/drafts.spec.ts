import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { designName, editor, gotoApp, urlParam } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const KEY = "streetlab-drafts";
const DEFAULT = "高雄 20m 現況（車本型）";

const panel = (page: Page) => page.getByRole("region", { name: "草稿匣與設計檔" });
const list = (page: Page) => panel(page).getByRole("list", { name: "已儲存的草稿" });
const status = (page: Page) => panel(page).locator("[data-drafts-status]");
const cards = (page: Page) => editor(page).locator("[data-remove-id]");

async function save(page: Page, name: string) {
  await panel(page).getByRole("textbox", { name: "草稿名稱" }).fill(name);
  await panel(page).getByRole("button", { name: "儲存目前設計" }).click();
  await expect(list(page)).toContainText(name);
}

async function importText(page: Page, text: string) {
  await panel(page).getByLabel("選擇要匯入的設計檔").setInputFiles({
    name: "a.streetlab.json",
    mimeType: "application/json",
    buffer: Buffer.from(text),
  });
}

function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") problems.push(msg.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

test.describe("草稿匣", () => {
  test("儲存、重新整理後仍在、載入可復原、改名、設為基準", async ({ page }) => {
    const problems = watchProblems(page);
    await gotoApp(page, "/?preset=khh-20m-after");
    await save(page, "方案 A");
    await gotoApp(page);
    await expect(list(page)).toContainText("方案 A");

    await panel(page).getByRole("button", { name: "載入草稿：方案 A" }).click();
    await expect(designName(page)).toHaveValue("方案 A");
    await expect(cards(page)).toHaveCount(10);
    await page.getByRole("button", { name: "復原", exact: true }).click();
    await expect(designName(page)).toHaveValue(DEFAULT);
    await expect(cards(page)).toHaveCount(8);

    await panel(page).getByRole("button", { name: "重新命名草稿：方案 A" }).click();
    await panel(page).getByRole("textbox", { name: "新的草稿名稱" }).fill("方案 B");
    await page.keyboard.press("Enter");
    await expect(list(page)).toContainText("方案 B");

    await panel(page).getByRole("button", { name: "設為對照基準：方案 B" }).click();
    await expect.poll(() => urlParam(page, "bn")).toBe("方案 B");
    expect(urlParam(page, "cmp")).toBe("custom");
    await expect(page.getByRole("region", { name: "改善前後對照模式" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("刪除後可復原", async ({ page }) => {
    await gotoApp(page);
    await save(page, "甲");
    await save(page, "乙");
    await panel(page).getByRole("button", { name: "刪除草稿：甲" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(1);
    await panel(page).getByRole("button", { name: "復原刪除「甲」" }).click();
    await expect(list(page).getByRole("listitem")).toHaveCount(2);
    await expect(list(page).getByRole("listitem").last()).toContainText("甲");
  });

  test("儲存空間已滿時說明原因，不當掉", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
    });
    await gotoApp(page);
    await panel(page).getByRole("button", { name: "儲存目前設計" }).click();
    await expect(status(page)).toContainText("儲存空間已滿");
    await expect(panel(page)).toContainText("還沒有草稿");
  });

  test("網站資料被封鎖時仍能使用頁面與匯出匯入", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await gotoApp(page);
    await expect(panel(page)).toContainText("瀏覽器封鎖了網站資料");
    await expect(panel(page).getByRole("button", { name: "儲存目前設計" })).toBeDisabled();
    await expect(panel(page).getByRole("button", { name: "匯出 JSON 檔" })).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test("損毀的資料不覆寫，確認後才清除", async ({ page }) => {
    await gotoApp(page);
    await page.evaluate((key) => localStorage.setItem(key, "{oops"), KEY);
    const problems = watchProblems(page);
    await gotoApp(page);
    await expect(panel(page)).toContainText("草稿資料讀不懂");
    await expect(panel(page).getByRole("button", { name: "儲存目前設計" })).toBeDisabled();
    const stored = () => page.evaluate((key) => localStorage.getItem(key), KEY);
    await panel(page).getByRole("button", { name: "清除草稿資料" }).click();
    expect(await stored()).toBe("{oops");
    await panel(page).getByRole("button", { name: "確定清除，無法復原" }).click();
    expect(await stored()).toBeNull();
    await save(page, "清除後");
    expect(problems).toEqual([]);
  });

  test("匯出後可以匯入還原，匯入可復原", async ({ page }) => {
    await gotoApp(page, "/?preset=khh-20m-after&name=交換用");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      panel(page).getByRole("button", { name: "匯出 JSON 檔" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("交換用.streetlab.json");
    const text = await readFile(await download.path(), "utf8");
    expect(JSON.parse(text).version).toBe(1);

    await gotoApp(page);
    await importText(page, text);
    await expect(status(page)).toContainText("已匯入：交換用");
    await expect(cards(page)).toHaveCount(10);
    await page.getByRole("button", { name: "復原", exact: true }).click();
    await expect(cards(page)).toHaveCount(8);
  });

  test("匯入錯誤用中文說明，目前設計不變", async ({ page }) => {
    await gotoApp(page);
    const narrow = {
      version: 1,
      design: { name: "x", rowWidthM: 12, segments: [{ kind: "motor-lane", widthM: 1 }] },
    };
    for (const [text, message] of [
      ["not json", "不是 JSON"],
      [JSON.stringify(narrow), "超出可調範圍"],
      [" ".repeat(70_000), "超過 64 KB"],
      ['{"version":9}', "version"],
    ] as const) {
      await importText(page, text);
      await expect(status(page)).toContainText(message);
    }
    await expect(cards(page)).toHaveCount(8);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`無障礙掃描與截圖（${scheme}）`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await gotoApp(page);
      await save(page, "方案 A：公車優先");
      await save(page, "方案 B：雙側保護型自行車道與加寬實體人行道的長名稱");
      await panel(page).getByRole("button", { name: "刪除草稿：方案 A：公車優先" }).click();
      await save(page, "方案 C");
      const scan = async () => {
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
      };
      await scan();
      if (process.env.SHOT_DIR) {
        const shot = `${process.env.SHOT_DIR}/drafts-${info.project.name}-${scheme}`;
        await panel(page).screenshot({ path: `${shot}.png` });
        await page.screenshot({ path: `${shot}-full.png`, fullPage: true });
      }
      await panel(page).getByRole("button", { name: "重新命名草稿：方案 C" }).click();
      await scan();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });
  }
});
