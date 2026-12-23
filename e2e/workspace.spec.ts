import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  designName,
  editor,
  expectSegments,
  gotoApp,
  removeButtons,
  tabTo,
  urlParam,
  urlSegments,
} from "./helpers";

const FOUR = "/?w=20&s=sw:2.5,bf:0.75,ml:3,cz:2";
const START = ["sw:2.5", "bf:0.75", "ml:3", "cz:2"];
const themeToggle = (page: Page) => page.getByRole("button", { name: "切換淺色或深色模式" });

test.describe("復原與重做", () => {
  test("按鈕：刪除與鏡像都能一步步復原、重做", async ({ page }) => {
    await gotoApp(page, FOUR);
    const undo = page.getByRole("button", { name: "復原" });
    const redo = page.getByRole("button", { name: "重做" });
    await expect(undo).toHaveAttribute("aria-disabled", "true");

    await page.getByRole("button", { name: "刪除第 3 段 汽機車車道" }).click();
    await page.getByRole("button", { name: "左右對稱鏡像" }).click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "bf:0.75", "sw:2.5"]);

    await undo.click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "cz:2"]);
    await undo.click();
    await expectSegments(page, START);
    await expect(undo).toHaveAttribute("aria-disabled", "true");

    await redo.click();
    await expectSegments(page, ["sw:2.5", "bf:0.75", "cz:2"]);
    // 重做途中改了別的，後面的重做就作廢
    await page.getByRole("button", { name: /^加寬 實體人行道/ }).click();
    await expect(redo).toHaveAttribute("aria-disabled", "true");
  });

  test("快捷鍵：Ctrl+Z、Ctrl+Shift+Z，且焦點不會掉到頁首", async ({ page }) => {
    await gotoApp(page, FOUR);
    await page.getByRole("button", { name: "+ 新增街道元件" }).click();
    await page.getByRole("button", { name: /^中央庇護島/ }).click();
    await expect(removeButtons(page)).toHaveCount(5);
    await page.getByRole("button", { name: /^加寬 中央庇護島/ }).focus();

    await page.keyboard.press("ControlOrMeta+z");
    await expectSegments(page, START);
    await expect(page.getByRole("button", { name: "復原" })).toBeFocused();
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(removeButtons(page)).toHaveCount(5);
  });

  test("在名稱欄打字時不攔截 Ctrl+Z", async ({ page }) => {
    await gotoApp(page, FOUR);
    await page.getByRole("button", { name: /^加寬 實體人行道/ }).click();
    await expect.poll(() => urlSegments(page)[0]).toBe("sw:2.75");
    await designName(page).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await page.waitForTimeout(200);
    expect(urlSegments(page)[0]).toBe("sw:2.75");
  });
});

test.describe("配色記憶", () => {
  test("重新整理後仍是選過的配色，而且首屏就套用", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await gotoApp(page);
    await themeToggle(page).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload({ waitUntil: "commit" });
    await page.waitForFunction(() => document.body !== null);
    // 還沒等應用程式掛載就要是深色
    expect(await page.locator("html").getAttribute("data-theme")).toBe("dark");
    await expect(themeToggle(page)).toHaveText("淺色");

    // 切回與系統相同的配色後，恢復跟隨系統
    await themeToggle(page).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(themeToggle(page)).toHaveText("淺色");
  });
});

test.describe("剖面圖", () => {
  test("純鍵盤可在圖上選取元件", async ({ page }) => {
    await gotoApp(page, FOUR);
    const lane = page.getByRole("button", { name: /^第 3 段 汽機車車道/ });
    await expect(lane).toHaveAttribute("aria-pressed", "false");
    await tabTo(page, lane);
    await expect(lane).toHaveCSS("stroke-width", "3px");
    await page.keyboard.press("Space");
    await expect(lane).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /^加寬 汽機車車道/ })).toBeFocused();
  });

  test("窄元件的寬度標註不互相重疊", async ({ page }) => {
    await gotoApp(page, "/?w=30&s=sw:3,bf:0.5,bf:0.75,bf:0.5,bf:0.75,bf:0.5,ml:3.25,bf:0.5,sw:3");
    const boxes = await page
      .locator("#streetlab-main-svg [data-dim-label]")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(9);
    const overlaps = boxes.flatMap((a, i) =>
      boxes.slice(i + 1).filter(
        (b) =>
          a.left < b.right && b.left < a.right && a.top + 1 < b.bottom && b.top + 1 < a.bottom,
      ),
    );
    expect(overlaps).toEqual([]);
  });

  test("超出路權時標示超出的公尺數", async ({ page }) => {
    await gotoApp(page, "/?w=12&s=sw:2.5,ml:3.5,ml:3.5,ml:3.5,sw:2.5");
    const svg = page.locator("#streetlab-main-svg");
    await expect(svg.getByText("超出路權 3.50 m")).toBeVisible();
    await expect(svg).toHaveAttribute("aria-label", /超出路權 3\.50 公尺/);
  });
});

test.describe("方向與新元件", () => {
  test("指定行車方向會寫進網址並改變單向最大值", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=ml:3,ml:3");
    await expect(page.getByText("單向最大（PPHPD）1,100")).toBeVisible();
    await page.getByRole("combobox", { name: "第 1 段 汽機車車道 行車方向" }).selectOption("up");
    await expectSegments(page, ["ml:3:u", "ml:3"]);
    await expect(page.getByText("單向最大（PPHPD）2,200")).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("combobox", { name: "第 1 段 汽機車車道 行車方向" }),
    ).toHaveValue("up");
  });

  test("元件庫有機車道、左轉專用道與公車停靠彎", async ({ page }) => {
    await gotoApp(page, "/?w=30&s=sw:2.5");
    await page.getByRole("button", { name: "+ 新增街道元件" }).click();
    for (const name of [/^機車道/, /^左轉專用道/, /^公車停靠彎/]) {
      await page.getByRole("button", { name }).click();
    }
    await expectSegments(page, ["sw:2.5", "sc:2", "lt:3", "bb:3"]);
  });

  test("拖曳時顯示插入位置", async ({ page, isMobile }) => {
    test.skip(isMobile, "原生拖曳不支援觸控，手機用左右移按鈕");
    await gotoApp(page, FOUR);
    const cards = editor(page).locator("[data-segment-id]");
    await cards.nth(0).hover({ position: { x: 60, y: 12 } });
    await page.mouse.down();
    await cards.nth(2).hover({ position: { x: 60, y: 12 } });
    await cards.nth(2).hover({ position: { x: 64, y: 14 } });
    await expect(cards.nth(2)).toHaveAttribute("data-drop-edge", "after");
    await page.mouse.up();
    await expectSegments(page, ["bf:0.75", "ml:3", "sw:2.5", "cz:2"]);
    await expect(editor(page).locator("[data-drop-edge]")).toHaveCount(0);
  });
});

test.describe("指標與出處", () => {
  test("左右兩側分開評級，診斷可連到規則出處", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=sw:3,ml:3,ml:3");
    await expect(page.getByText("左側 A（有效 2.4m）")).toBeVisible();
    await expect(page.getByText("右側 F（有效 0m）")).toBeVisible();
    await page.getByRole("button", { name: /消防車通行需求.*檢視規則出處/ }).click();
    const rule = page.getByRole("dialog").locator("#rule-fire-access");
    await expect(rule).toBeFocused();
    await expect(rule).toBeInViewport();
    await expect(rule).toContainText("劃設消防車輛救災活動空間指導原則");
  });

  test("進階參數會改變試算，並可恢復預設", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=ml:3,ml:3");
    await page.getByText("進階參數（敏感度分析）").click();
    await page.getByRole("slider", { name: /小客車平均乘載/ }).fill("1.7");
    await expect(page.getByText("單向最大（PPHPD）1,438")).toBeVisible();
    await page.getByRole("button", { name: "恢復預設參數" }).click();
    await expect(page.getByText("單向最大（PPHPD）1,100")).toBeVisible();
    expect(urlParam(page, "s")).toBe("ml:3,ml:3");
  });
});

test.describe("安全標頭與匯出", () => {
  test("有 CSP 與其他安全標頭，操作過程沒有任何違規或錯誤", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") problems.push(msg.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));

    const response = await page.goto("/");
    const headers = response!.headers();
    expect(headers["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+'/);
    expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-powered-by"]).toBeUndefined();

    await expect(editor(page)).toBeVisible();
    await themeToggle(page).click();
    await page.getByRole("button", { name: "開啟前後對照" }).click();
    await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "匯出 PNG 圖卡" }).click(),
    ]);
    expect(problems).toEqual([]);
  });

  test("深色 SVG：換成深色色碼，且不含選取狀態與按鈕語意", async ({ page }) => {
    await gotoApp(page, FOUR);
    await page.getByRole("combobox", { name: "匯出配色" }).selectOption("dark");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "匯出 SVG" }).click(),
    ]);
    const svg = await readFile(await file.path(), "utf8");
    expect(svg).toContain("#141310");
    expect(svg).not.toContain("#fafaf8");
    for (const leftover of ["var(--", "data-export-ignore", "data-sel", 'role="button"', "tabindex"]) {
      expect(svg).not.toContain(leftover);
    }
  });
});
