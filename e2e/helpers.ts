import { expect, type Locator, type Page } from "@playwright/test";

export const DEFAULT_NAME = "高雄 20m 現況（車本型）";

/** 開啟頁面並等到可以操作：伺服器輸出的按鈕在 React 接手前點了沒有作用 */
export async function gotoApp(page: Page, path = "/") {
  await page.goto(path);
  await waitForApp(page);
}

export async function waitForApp(page: Page) {
  await expect(editor(page)).toBeVisible();
  await expect
    .poll(() =>
      editor(page)
        .getByRole("button")
        .first()
        .evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactProps"))),
    )
    .toBe(true);
}

export function editor(page: Page): Locator {
  return page.getByRole("region", { name: "街道斷面編輯器" });
}

export function compareRegion(page: Page): Locator {
  return page.getByRole("region", { name: "改善前後對照模式" });
}

export function designName(page: Page): Locator {
  return page.getByRole("textbox", { name: "設計名稱" });
}

export function rowWidthInput(page: Page): Locator {
  return page.getByRole("spinbutton", { name: "自訂路權寬度（公尺）" });
}

/** 網址裡的斷面元件，例如 ["sw:2.5", "ml:3"]；沒有參數時為空陣列 */
export function urlSegments(page: Page): string[] {
  return new URL(page.url()).searchParams.get("s")?.split(",") ?? [];
}

export function urlParam(page: Page, key: string): string | null {
  return new URL(page.url()).searchParams.get(key);
}

export async function expectSegments(page: Page, expected: string[]) {
  await expect.poll(() => urlSegments(page)).toEqual(expected);
}

/** 每段一個刪除鈕；手機上未展開的卡片也算在內，所以可用來數段數 */
export function removeButtons(page: Page): Locator {
  return editor(page).locator("[data-remove-id]");
}

/** 手機上的展開鈕；桌機沒有 */
export function moreButton(page: Page, position: number): Locator {
  return editor(page).getByRole("button", { name: new RegExp(`^第 ${position} 段 .*的更多操作$`) });
}

/** 展開第 n 段，讓移動、方向、刪除可以操作；桌機本來就全部顯示 */
export async function openCard(page: Page, position: number, { keyboard = false } = {}) {
  const more = moreButton(page, position);
  if (!(await more.isVisible()) || (await more.getAttribute("aria-expanded")) === "true") return;
  if (keyboard) {
    await tabTo(page, more);
    await page.keyboard.press("Enter");
  } else {
    await more.click();
  }
  await expect(more).toHaveAttribute("aria-expanded", "true");
}

/** 只用 Tab／Shift+Tab 走到目標，走不到就失敗 */
export async function tabTo(page: Page, target: Locator, backwards = false) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 150; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  throw new Error(`用 Tab 鍵走不到目標：${String(target)}`);
}

/** 目前焦點所在的按鈕，以及它屬於第幾段、該段寬度 */
export function focusedControl(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    const card = el?.closest("[draggable]");
    return {
      label: el?.getAttribute("aria-label") ?? el?.tagName ?? null,
      position: Number(card?.textContent?.match(/#(\d+)/)?.[1] ?? 0),
      width: card?.textContent?.match(/(\d+\.\d{2}) m/)?.[1] ?? null,
    };
  });
}
