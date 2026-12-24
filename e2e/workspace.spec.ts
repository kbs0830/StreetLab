import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  designName,
  editor,
  expectSegments,
  gotoApp,
  moreButton,
  openCard,
  removeButtons,
  tabTo,
  urlParam,
  urlSegments,
  waitForApp,
} from "./helpers";

const FOUR = "/?w=20&s=sw:2.5,bf:0.75,ml:3,cz:2";
const START = ["sw:2.5", "bf:0.75", "ml:3", "cz:2"];
const mainDiagram = (page: Page) =>
  page.getByRole("region", { name: "街道斷面工程圖" }).locator("svg:visible");
const themeToggle = (page: Page) => page.getByRole("button", { name: "切換淺色或深色模式" });

test.describe("復原與重做", () => {
  test("按鈕：刪除與鏡像都能一步步復原、重做", async ({ page }) => {
    await gotoApp(page, FOUR);
    const undo = page.getByRole("button", { name: "復原" });
    const redo = page.getByRole("button", { name: "重做" });
    await expect(undo).toHaveAttribute("aria-disabled", "true");

    await openCard(page, 3);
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
    await waitForApp(page);
    await expect(themeToggle(page)).toHaveText("淺色");

    // 切回與系統相同的配色後，恢復跟隨系統
    await themeToggle(page).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(themeToggle(page)).toHaveText("淺色");
  });
});

test.describe("剖面圖", () => {
  test("純鍵盤可在圖上選取元件", async ({ page, isMobile }) => {
    test.skip(isMobile, "窄版圖的元件太窄，鍵盤改用編輯卡片");
    await gotoApp(page, FOUR);
    const lane = page.getByRole("button", { name: /^第 3 段 汽機車車道/ });
    await expect(lane).toHaveAttribute("aria-pressed", "false");
    await tabTo(page, lane);
    await expect(lane).toHaveCSS("stroke-width", "3px");
    await page.keyboard.press("Space");
    await expect(lane).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /^加寬 汽機車車道/ })).toBeFocused();
  });

  for (const [title, path, count] of [
    ["窄元件", "/?w=30&s=sw:3,bf:0.5,bf:0.75,bf:0.5,bf:0.75,bf:0.5,ml:3.25,bf:0.5,sw:3", 9],
    ["改善版模板", "/?w=20&s=sw:2.5,bp:1.5,bf:0.75,cz:2,ml:3,ri:2,ml:3,bp:1.5,bf:0.75,sw:3", 10],
  ] as const) {
    test(`${title}：寬度與名稱不互相重疊，也不必左右捲動`, async ({ page }) => {
      await gotoApp(page, path);
      const boxes = await mainDiagram(page)
        .locator("[data-dim-label], [data-name-label]")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
      expect(boxes.length).toBeGreaterThanOrEqual(count);
      // 字框含行高留白，容許 1.5px 以內的相疊
      const overlaps = boxes.flatMap((a, i) =>
        boxes.slice(i + 1).filter(
          (b) =>
            a.left + 0.5 < b.right &&
            b.left + 0.5 < a.right &&
            a.top + 1.5 < b.bottom &&
            b.top + 1.5 < a.bottom,
        ),
      );
      expect(overlaps).toEqual([]);
      const fits = await mainDiagram(page).evaluate((el) => {
        const box = el.getBoundingClientRect();
        return box.left >= 0 && box.right <= document.documentElement.clientWidth;
      });
      expect(fits).toBe(true);
    });
  }

  test("名稱用中文，不出現代碼；匯出的對照圖也帶名稱", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=ms:1.5,cz:2,bp:1.5,bf:0.75,ml:3");
    const names = await mainDiagram(page).locator("[data-name-label]").allTextContents();
    expect(names).toHaveLength(5);
    for (const name of names) expect(name).toMatch(/^[\u4e00-\u9fff／]+$/);

    await page.getByRole("button", { name: "開啟前後對照" }).click();
    // 匯出圖卡取用的寬版不顯示在畫面上，但名稱要在
    await expect(page.locator("#streetlab-after-svg [data-name-label]")).toHaveCount(5);
    await expect(page.locator("#streetlab-after-svg")).toBeHidden();
  });

  test("超出路權時標示超出的公尺數", async ({ page }) => {
    await gotoApp(page, "/?w=12&s=sw:2.5,ml:3.5,ml:3.5,ml:3.5,sw:2.5");
    const svg = mainDiagram(page);
    await expect(svg.getByText("超出路權 3.50 m")).toBeVisible();
    await expect(svg).toHaveAttribute("aria-label", /超出路權 3\.50 公尺/);
  });
});

test.describe("方向與新元件", () => {
  test("指定行車方向會寫進網址並改變單向最大值", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=ml:3,ml:3");
    await expect(page.getByText("單向最大（PPHPD）1,100")).toBeVisible();
    await openCard(page, 1);
    await page.getByRole("combobox", { name: "第 1 段 汽機車車道 行車方向" }).selectOption("up");
    await expectSegments(page, ["ml:3:u", "ml:3"]);
    await expect(page.getByText("單向最大（PPHPD）2,200")).toBeVisible();
    await page.reload();
    await waitForApp(page);
    await openCard(page, 1);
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
    // 真的滑鼠會一直動、連續送出 dragover；只移動一兩次時，慢的機器會漏掉
    const target = (await cards.nth(2).boundingBox())!;
    let step = 0;
    await expect(async () => {
      step += 1;
      await page.mouse.move(target.x + 60 + (step % 8), target.y + 14);
      await expect(cards.nth(2)).toHaveAttribute("data-drop-edge", "after", { timeout: 200 });
    }).toPass({ timeout: 10_000 });
    await page.mouse.up();
    await expectSegments(page, ["bf:0.75", "ml:3", "sw:2.5", "cz:2"]);
    await expect(editor(page).locator("[data-drop-edge]")).toHaveCount(0);
  });
});

test.describe("手機卡片", () => {
  test("只有選取的卡片展開，十段的清單不超過兩個螢幕高", async ({ page, isMobile }) => {
    test.skip(!isMobile, "桌機的卡片一律展開");
    await gotoApp(page, "/?w=20&s=sw:2.5,bp:1.5,bf:0.75,cz:2,ml:3,ri:2,ml:3,bp:1.5,bf:0.75,sw:3");
    await openCard(page, 5);
    await expect(editor(page).locator("[aria-expanded=true][aria-controls^=segment-more]")).toHaveCount(1);
    await expect(removeButtons(page).nth(4)).toBeVisible();
    await expect(removeButtons(page).nth(0)).toBeHidden();
    const listHeight = await editor(page)
      .locator("[data-segment-id]")
      .evaluateAll(
        (els) =>
          els.at(-1)!.getBoundingClientRect().bottom - els[0]!.getBoundingClientRect().top,
      );
    expect(listHeight).toBeLessThan(800);

    await moreButton(page, 5).click();
    await expect(removeButtons(page).nth(4)).toBeHidden();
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

    await waitForApp(page);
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
