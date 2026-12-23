import { expect, test } from "@playwright/test";
import {
  DEFAULT_NAME,
  compareRegion,
  designName,
  editor,
  expectSegments,
  gotoApp,
  removeButtons,
  rowWidthInput,
  urlParam,
  urlSegments,
  openCard,
  waitForApp,
} from "./helpers";

// 四段寬度、種類各異，方便辨認誰被改動
const FOUR = "/?w=20&s=sw:2.5,bf:0.75,ml:3,cz:2";

test.describe("編輯流程", () => {
  test("新增、加寬、縮窄、移動、刪除元件都會寫回網址", async ({ page }) => {
    await gotoApp(page, FOUR);

    await page.getByRole("button", { name: "+ 新增街道元件" }).click();
    await page.getByRole("button", { name: /^中央庇護島/ }).click();
    await expect(removeButtons(page)).toHaveCount(5);
    // 插在目前選取段（第 1 段）後面
    await expect.poll(() => urlSegments(page)[1]).toMatch(/^ri:/);
    await openCard(page, 2);
    await page.getByRole("button", { name: "刪除第 2 段 中央庇護島" }).click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "ml:3", "cz:2"]);

    await page.getByRole("button", { name: /^加寬 實體人行道/ }).click();
    await expectSegments(page, ["sw:2.75", "bf:0.75", "ml:3", "cz:2"]);
    await page.getByRole("button", { name: /^縮窄 實體人行道/ }).click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "ml:3", "cz:2"]);

    await openCard(page, 1);
    await page.getByRole("button", { name: "將 實體人行道 右移" }).click();
    await expectSegments(page, ["bf:0.75", "sw:2.5", "ml:3", "cz:2"]);
    await page.getByRole("button", { name: "將 實體人行道 左移" }).click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "ml:3", "cz:2"]);
  });

  test("左右對稱鏡像", async ({ page }) => {
    await gotoApp(page, FOUR);
    await page.getByRole("button", { name: "左右對稱鏡像" }).click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "bf:0.75", "sw:2.5"]);
  });

  test("自訂路權寬度可逐字輸入 25", async ({ page }) => {
    await gotoApp(page);
    const input = rowWidthInput(page);
    await input.focus();
    await page.keyboard.press("ControlOrMeta+a");
    // 打到「2」時低於下限，不可被改回原值
    await input.pressSequentially("2");
    await expect(input).toHaveValue("2");
    await input.pressSequentially("5");
    await expect(input).toHaveValue("25");
    await expect.poll(() => urlParam(page, "w")).toBe("25");
    await input.blur();
    await expect(input).toHaveValue("25");
  });

  test("路權寬度按鈕會標示目前值", async ({ page }) => {
    await gotoApp(page);
    const button = editor(page).getByRole("button", { name: "30m", exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(rowWidthInput(page)).toHaveValue("30");
  });
});

test.describe("剖面圖與分享", () => {
  test("點剖面圖上的元件，焦點移到該段的加寬按鈕", async ({ page }) => {
    await gotoApp(page, FOUR);
    const diagram = page.getByRole("region", { name: "街道斷面工程圖" });
    await diagram.locator("svg:visible .svg-segment").nth(2).click();
    const grow = page.getByRole("button", { name: /^加寬 汽機車車道/ });
    await expect(grow).toBeFocused();
    await expect(grow).toBeInViewport();
    await page.keyboard.press("Enter");
    await expectSegments(page, ["sw:2.5", "bf:0.75", "ml:3.25", "cz:2"]);
  });

  test("複製分享連結會複製目前網址並顯示回饋", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await gotoApp(page, FOUR);
    await page.getByRole("button", { name: "複製分享連結" }).click();
    await expect(page.getByRole("status")).toHaveText("已複製分享連結");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  });
});

test.describe("模板與網址狀態", () => {
  const PRESETS = [
    { button: /高雄 20m 人本改善版/, name: "高雄 20m 人本改善版", w: "20" },
    { button: /台灣 15m 學區通學路/, name: "台灣 15m 學區通學路", w: "15" },
    { button: /高雄 30m 輕軌人本幹道/, name: "高雄 30m 輕軌人本幹道", w: "30" },
    { button: /日本福岡 20m/, name: "日本福岡 20m 都市街道", w: "20" },
    { button: /荷蘭 20m 保護型街道/, name: "荷蘭 20m 保護型街道", w: "20" },
    { button: /高雄 20m 現況/, name: DEFAULT_NAME, w: "20" },
  ];

  test("切換預設模板", async ({ page }) => {
    await gotoApp(page);
    for (const preset of PRESETS) {
      await page.getByRole("button", { name: preset.button }).click();
      await expect(designName(page)).toHaveValue(preset.name);
      await expect.poll(() => urlParam(page, "name")).toBe(preset.name);
      expect(urlParam(page, "w")).toBe(preset.w);
      expect(urlSegments(page).length).toBe(await removeButtons(page).count());
    }
  });

  test("重新整理後由網址還原設計", async ({ page }) => {
    await gotoApp(page, FOUR);
    await page.getByRole("button", { name: /^加寬 實體人行道/ }).click();
    await openCard(page, 4);
    await page.getByRole("button", { name: "將 停車／臨停卸貨彎 左移" }).click();
    await designName(page).fill("我的測試街道");
    await expect.poll(() => urlParam(page, "name")).toBe("我的測試街道");
    await expectSegments(page, ["sw:2.75", "bf:0.75", "cz:2", "ml:3"]);
    const before = await removeButtons(page).evaluateAll((els) =>
      els.map((el) => el.getAttribute("aria-label")),
    );

    await page.reload();
    await waitForApp(page);

    await expect(designName(page)).toHaveValue("我的測試街道");
    await expect(rowWidthInput(page)).toHaveValue("20");
    await expectSegments(page, ["sw:2.75", "bf:0.75", "cz:2", "ml:3"]);
    await expect
      .poll(() =>
        removeButtons(page).evaluateAll((els) => els.map((el) => el.getAttribute("aria-label"))),
      )
      .toEqual(before);
  });

  for (const [title, query] of [
    ["未知的元件代碼", "w=20&s=zz:3"],
    ["寬度不是數字", "w=abc&s=sw:2.5"],
    ["路權寬度超出範圍", "w=999&s=sw:2.5"],
    ["缺少元件參數", "w=20"],
  ] as const) {
    test(`網址無效（${title}）時退回預設模板並提示`, async ({ page }) => {
      await gotoApp(page, `/?${query}`);
      await expect(page.getByText("網址中的斷面參數格式無效")).toBeVisible();
      await expect(designName(page)).toHaveValue(DEFAULT_NAME);
      await expect(removeButtons(page)).toHaveCount(8);
    });
  }

  test("重設按鈕回到目前模板（重新整理後仍認得）", async ({ page }) => {
    await gotoApp(page);
    await page.getByRole("button", { name: /台灣 15m 學區通學路/ }).click();
    await expect(removeButtons(page)).toHaveCount(7);
    const original = urlSegments(page);

    await openCard(page, 1);
    await page.getByRole("button", { name: "刪除第 1 段 實體人行道" }).click();
    await expect(removeButtons(page)).toHaveCount(6);
    await page.reload();
    await waitForApp(page);
    await page.getByRole("button", { name: "重設為目前模板" }).click();

    await expect(removeButtons(page)).toHaveCount(7);
    await expectSegments(page, original);
    await expect(designName(page)).toHaveValue("台灣 15m 學區通學路");
  });
});

test.describe("前後對照", () => {
  test("開啟、換基準、重新整理與關閉", async ({ page }) => {
    await gotoApp(page);
    await page.getByRole("button", { name: /高雄 30m 輕軌人本幹道/ }).click();
    await page.getByRole("button", { name: "開啟前後對照" }).click();

    const region = compareRegion(page);
    await expect(region).toBeVisible();

    // 寬螢幕為左右並列；窄螢幕可能改成分頁，有分頁就先切過去
    async function expectDiagram(tabName: RegExp, name: string) {
      const tab = region.getByRole("tab", { name: tabName });
      if (await tab.isVisible()) await tab.click();
      await expect(region.getByRole("img", { name: new RegExp(`^${name}`) })).toBeVisible();
    }
    const beforeTab = /before|改善前|現況/i;
    const afterTab = /after|改善後|編輯中/i;

    await expectDiagram(beforeTab, "高雄 20m 現況");
    await expectDiagram(afterTab, "高雄 30m 輕軌人本幹道");

    await region.getByRole("combobox").selectOption("tw-15m-school");
    await expect.poll(() => urlParam(page, "cmp")).toBe("tw-15m-school");
    await expectDiagram(beforeTab, "台灣 15m 學區通學路");

    await page.reload();
    await waitForApp(page);
    await expect(region.getByRole("combobox")).toHaveValue("tw-15m-school");
    await expectDiagram(afterTab, "高雄 30m 輕軌人本幹道");

    await page.getByRole("button", { name: "關閉前後對照" }).click();
    await expect(region).toBeHidden();
    await expect.poll(() => urlParam(page, "cmp")).toBeNull();
  });
});

test.describe("自訂對照基準", () => {
  test("把目前設計設為基準後，重新整理仍還原", async ({ page }) => {
    await gotoApp(page, `${FOUR}&name=Baseline&cmp=khh-20m-before`);
    const region = compareRegion(page);
    await region.getByRole("button", { name: "把目前設計設為對照基準" }).click();
    await expect.poll(() => urlParam(page, "bs")).toBe("sw:2.5,bf:0.75,ml:3,cz:2");

    // 之後再改設計，基準不能跟著變
    await page.getByRole("button", { name: /^加寬 實體人行道/ }).click();
    await expectSegments(page, ["sw:2.75", "bf:0.75", "ml:3", "cz:2"]);
    await page.reload();
    await waitForApp(page);

    await expect(region.getByRole("combobox")).toHaveValue("custom");
    expect(urlParam(page, "bs")).toBe("sw:2.5,bf:0.75,ml:3,cz:2");
    await expect(region.getByText("+10% · 2.5m → 2.75m")).toBeVisible();
  });

  test("基準參數無效時退回模板並提示", async ({ page }) => {
    await gotoApp(page, "/?cmp=custom&bw=20&bs=zz:9");
    await expect(page.getByText("網址中的對照基準參數格式無效")).toBeVisible();
    await expect(compareRegion(page).getByRole("combobox")).toHaveValue("khh-20m-before");
  });

  test("窄螢幕分頁可用方向鍵切換", async ({ page, isMobile }) => {
    test.skip(!isMobile, "寬螢幕並排顯示，沒有分頁");
    await gotoApp(page, "/?cmp=khh-20m-before");
    const region = compareRegion(page);
    const before = region.getByRole("tab", { name: /Before/ });
    const after = region.getByRole("tab", { name: /After/ });
    await after.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(before).toBeFocused();
    await expect(before).toHaveAttribute("aria-selected", "true");
    await expect(region.getByRole("tabpanel")).toHaveCount(1);
    await page.keyboard.press("End");
    await expect(after).toBeFocused();
  });
});

test.describe("深淺色切換", () => {
  test("系統為深色時可切到淺色再切回", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoApp(page);
    const toggle = page.getByRole("button", { name: "切換淺色或深色模式" });
    const body = page.locator("body");

    await expect(body).toHaveCSS("background-color", "rgb(15, 15, 13)");
    await expect(toggle).toHaveText("淺色");

    await toggle.click();
    await expect(body).toHaveCSS("background-color", "rgb(250, 250, 248)");
    await expect(toggle).toHaveText("深色");

    await toggle.click();
    await expect(body).toHaveCSS("background-color", "rgb(15, 15, 13)");
    await expect(toggle).toHaveText("淺色");
  });
});
