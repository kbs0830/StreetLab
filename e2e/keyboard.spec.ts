import { expect, test } from "@playwright/test";
import {
  editor,
  expectSegments,
  focusedControl,
  gotoApp,
  openCard,
  removeButtons,
  tabTo,
} from "./helpers";

// 本檔只用鍵盤操作，不呼叫 click／focus。
// 兩條車道名稱相同、寬度不同，能抓到「焦點留在原位置」的退化。
const URL_MIXED = "/?w=20&s=sw:2.5,ml:3.5,ml:3,bf:0.75,cz:2";

test.describe("純鍵盤操作", () => {
  test("開啟元件庫並新增元件，焦點留在元件按鈕上可連續新增", async ({ page }) => {
    await gotoApp(page, URL_MIXED);
    const toggle = page.getByRole("button", { name: "+ 新增街道元件" });
    await tabTo(page, toggle);
    await page.keyboard.press("Enter");

    const add = page.getByRole("button", { name: /^中央庇護島/ });
    await tabTo(page, add);
    await page.keyboard.press("Enter");
    await expect(removeButtons(page)).toHaveCount(6);
    await expect(add).toBeFocused();
    await page.keyboard.press("Space");
    await expect(removeButtons(page)).toHaveCount(7);
    await expect(add).toBeFocused();
  });

  test("連續右移、左移時焦點跟著同一段走", async ({ page }) => {
    await gotoApp(page, URL_MIXED);
    // 第 2 段（寬 3.50 的車道）
    await openCard(page, 2, { keyboard: true });
    const right = editor(page).getByRole("button", { name: "將 汽機車車道 右移" }).first();
    await tabTo(page, right);
    const start = await focusedControl(page);
    expect(start).toMatchObject({ position: 2, width: "3.50" });

    for (const position of [3, 4, 5]) {
      await page.keyboard.press("Enter");
      await expect.poll(() => focusedControl(page)).toEqual({ ...start, position });
    }
    await expectSegments(page, ["sw:2.5", "ml:3", "bf:0.75", "cz:2", "ml:3.5"]);

    // 到最右邊：焦點留在原按鈕，順序不再改變
    await expect(page.locator(":focus")).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await focusedControl(page)).toEqual({ ...start, position: 5 });
    await expectSegments(page, ["sw:2.5", "ml:3", "bf:0.75", "cz:2", "ml:3.5"]);

    // Shift+Tab 到同一段的左移鈕，一路移到最左邊
    await page.keyboard.press("Shift+Tab");
    const left = await focusedControl(page);
    expect(left).toMatchObject({ position: 5, width: "3.50" });
    expect(left.label).toMatch(/左移$/);

    for (const position of [4, 3, 2, 1]) {
      await page.keyboard.press("Enter");
      await expect.poll(() => focusedControl(page)).toEqual({ ...left, position });
    }
    await expect(page.locator(":focus")).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    expect(await focusedControl(page)).toEqual({ ...left, position: 1 });
    await expectSegments(page, ["ml:3.5", "sw:2.5", "ml:3", "bf:0.75", "cz:2"]);
  });

  for (const { verb, limit } of [
    { verb: "加寬", limit: "6.00" },
    { verb: "縮窄", limit: "1.00" },
  ]) {
    test(`${verb}到上下限後焦點留在按鈕上`, async ({ page }) => {
      await gotoApp(page, URL_MIXED);
      const button = page.getByRole("button", { name: new RegExp(`^${verb} 實體人行道`) });
      await tabTo(page, button);

      // 人行道 2.50，級距 0.25，範圍 1.00–6.00
      const presses = verb === "加寬" ? 16 : 8; // 多按兩下，確認超過界限不會再變
      for (let i = 0; i < presses; i += 1) await page.keyboard.press("Enter");
      await expect.poll(async () => (await focusedControl(page)).width).toBe(limit);
      await expect(button).toBeFocused();
      await expect(button).toHaveAttribute("aria-disabled", "true");

      await page.keyboard.press("Enter");
      await page.keyboard.press("Space");
      await expect(button).toBeFocused();
      expect((await focusedControl(page)).width).toBe(limit);
    });
  }

  test("刪除中間段後焦點移到下一段的刪除鈕", async ({ page }) => {
    await gotoApp(page, URL_MIXED);
    await openCard(page, 2, { keyboard: true });
    await tabTo(page, removeButtons(page).nth(1));
    await page.keyboard.press("Enter");

    await expectSegments(page, ["sw:2.5", "ml:3", "bf:0.75", "cz:2"]);
    await expect(removeButtons(page).nth(1)).toBeFocused();
    expect(await focusedControl(page)).toMatchObject({ position: 2, width: "3.00" });

    // 焦點還在清單裡，可以接著刪
    await page.keyboard.press("Enter");
    await expectSegments(page, ["sw:2.5", "bf:0.75", "cz:2"]);
    await expect(removeButtons(page).nth(1)).toBeFocused();
  });

  test("刪除最後一段後焦點移到前一段的刪除鈕", async ({ page }) => {
    await gotoApp(page, URL_MIXED);
    await openCard(page, 5, { keyboard: true });
    await tabTo(page, removeButtons(page).nth(4));
    await page.keyboard.press("Space");

    await expectSegments(page, ["sw:2.5", "ml:3.5", "ml:3", "bf:0.75"]);
    await expect(removeButtons(page).nth(3)).toBeFocused();
  });

  test("刪到只剩一段時焦點仍留在該段卡片內", async ({ page }) => {
    await gotoApp(page, "/?w=20&s=sw:2.5,bf:0.75");
    await openCard(page, 1, { keyboard: true });
    await tabTo(page, removeButtons(page).first());
    await page.keyboard.press("Enter");

    await expect(removeButtons(page)).toHaveCount(1);
    await expect.poll(async () => (await focusedControl(page)).position).toBe(1);
  });
});
