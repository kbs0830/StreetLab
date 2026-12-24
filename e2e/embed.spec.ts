import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { designName, editor, gotoApp, rowWidthInput, urlParam } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const AFTER = "高雄 20m 人本改善版";
const BEFORE = "高雄 20m 現況（車本型）";

function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") problems.push(msg.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

/** 按鈕要等 React 接手後點了才有作用 */
async function gotoEmbed(page: Page, path: string) {
  await page.goto(path);
  const link = page.getByRole("link", { name: "在 StreetLab 開啟完整編輯器" });
  await expect
    .poll(() => link.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))))
    .toBe(true);
}

test.describe("深層連結", () => {
  test("preset 與 name 決定斷面，編輯後改用 w／s", async ({ page }) => {
    await gotoApp(page, "/?preset=khh-20m-after&cmp=khh-20m-before&name=博愛路試算");
    await expect(designName(page)).toHaveValue("博愛路試算");
    await expect(editor(page).locator("[data-remove-id]")).toHaveCount(10);
    await expect(page.getByRole("region", { name: "改善前後對照模式" })).toBeVisible();

    await rowWidthInput(page).fill("22");
    await expect.poll(() => urlParam(page, "w")).toBe("22");
    expect(urlParam(page, "preset")).toBeNull();
    expect(urlParam(page, "s")).not.toBeNull();
    expect(urlParam(page, "cmp")).toBe("khh-20m-before");
  });

  test("明確的 w／s 優先於 preset", async ({ page }) => {
    await gotoApp(page, "/?preset=khh-20m-after&w=12&s=ml:3,ml:3");
    await expect(editor(page).locator("[data-remove-id]")).toHaveCount(2);
  });

  test("不存在的 id 退回預設模板並告知", async ({ page }) => {
    await gotoApp(page, "/?preset=constructor&cmp=nope");
    await expect(designName(page)).toHaveValue(BEFORE);
    await expect(page.getByText("網址指定的模板不存在")).toBeVisible();
    await expect(page.getByText("網址中的對照基準參數格式無效")).toBeVisible();
  });

  test("OG metadata 跟著 preset，首頁有帶 nonce 的結構化資料", async ({ page, request }) => {
    const html = await (await request.get("/?preset=khh-20m-after")).text();
    expect(html).toContain(`content="${AFTER}（20 m）· StreetLab"`);
    expect(html).toContain("/og?w=20&amp;s=");

    const problems = watchProblems(page);
    const response = await page.goto("/");
    const nonce = /'nonce-([^']+)'/.exec(response!.headers()["content-security-policy"]!)![1];
    const raw = await (await request.get("/")).text();
    expect(raw).toMatch(/<script type="application\/ld\+json" nonce="[^"]+"/);
    const script = page.locator('script[type="application/ld+json"]');
    expect(await script.evaluate((el: HTMLScriptElement) => el.nonce)).toBe(nonce);
    const data = JSON.parse((await script.textContent())!);
    expect(data).toMatchObject({
      "@type": "WebApplication",
      url: "https://street.kbs0830.com/",
      author: { name: "PINGWEI LI" },
    });
    await expect(editor(page)).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("robots.txt 與 sitemap.xml", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Sitemap: https://street.kbs0830.com/sitemap.xml");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<loc>https://street.kbs0830.com/</loc>");
    expect(sitemap).not.toContain("embed");
  });
});

test.describe("框架嵌入標頭", () => {
  test("只有 /embed 能被指定的網站框住", async ({ request }) => {
    const embed = await request.get("/embed?preset=khh-20m-after");
    expect(embed.status()).toBe(200);
    expect(embed.headers()["x-frame-options"]).toBeUndefined();
    expect(embed.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'self' https://kbs0830.com https://www.kbs0830.com",
    );
    expect(embed.headers()["x-content-type-options"]).toBe("nosniff");

    for (const [path, status] of [
      ["/", 200],
      ["/no-such-page", 404],
      ["/embed/x", 404],
      ["/embedded", 404],
      ["/EMBED", 404],
      ["/robots.txt", 200],
    ] as const) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(status);
      expect(response.headers()["x-frame-options"], path).toBe("DENY");
      expect(response.headers()["content-security-policy"], path).toContain(
        "frame-ancestors 'none'",
      );
    }
  });

  test("同源頁面可以框住 /embed，框不住首頁", async ({ page }) => {
    await gotoApp(page);
    await page.evaluate(() => {
      for (const src of ["/embed", "/"]) {
        const frame = document.createElement("iframe");
        frame.src = src;
        frame.title = src;
        document.body.append(frame);
      }
    });
    await expect(
      page.frameLocator('iframe[title="/embed"]').getByRole("link", { name: /完整編輯器/ }),
    ).toBeVisible();
    await expect(page.frameLocator('iframe[title="/"]').getByRole("heading")).toHaveCount(0);
  });
});

test.describe("嵌入頁", () => {
  test("顯示斷面與三個指標，可切換改善前後，連結帶著同一份設計", async ({ page }) => {
    const problems = watchProblems(page);
    await gotoEmbed(page, "/embed?preset=khh-20m-after&cmp=khh-20m-before");
    await expect(page.getByRole("heading")).toContainText(AFTER);
    await expect(page.locator("dt")).toHaveText([
      "運人容量（雙向合計）",
      "高齡者過街秒數",
      "行人服務水準 LOS",
    ]);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const values = page.locator("dl dd.font-mono");
    const afterValues = await values.allTextContents();

    await page.getByRole("button", { name: "改善前 Before" }).click();
    await expect(page.getByRole("heading")).toContainText(BEFORE);
    expect(await values.allTextContents()).not.toEqual(afterValues);

    const link = page.getByRole("link", { name: "在 StreetLab 開啟完整編輯器" });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener");
    const [opened] = await Promise.all([page.waitForEvent("popup"), link.click()]);
    await expect(designName(opened)).toHaveValue(AFTER);
    expect(urlParam(opened, "cmp")).toBe("khh-20m-before");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(problems).toEqual([]);
  });

  test("沒有可比較的對象時不顯示切換；錯誤的 id 會告知", async ({ page }) => {
    await gotoEmbed(page, "/embed");
    await expect(page.getByRole("group", { name: "改善前後切換" })).toHaveCount(0);
    await gotoEmbed(page, "/embed?preset=nope");
    await expect(page.getByText("網址指定的模板不存在")).toBeVisible();
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`無障礙掃描與截圖（${scheme}）`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await gotoEmbed(page, "/embed?preset=khh-20m-after&cmp=khh-20m-before");
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
      if (process.env.SHOT_DIR) {
        await page.screenshot({
          path: `${process.env.SHOT_DIR}/embed-${info.project.name}-${scheme}.png`,
          fullPage: true,
        });
      }
    });
  }
});
