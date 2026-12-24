import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { en } from "../src/i18n/en";
import { ja } from "../src/i18n/ja";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SITE = "https://street.kbs0830.com";
const LANGS = [en, ja] as const;

/** 等 React 接手：伺服器輸出的按鈕在這之前點了沒有作用 */
async function gotoLang(page: Page, t: typeof en, query = "") {
  await page.goto(`${t.home}${query}`);
  const region = page.getByRole("region", { name: t.editor.region });
  await expect(region).toBeVisible();
  await expect
    .poll(() =>
      region
        .getByRole("button")
        .first()
        .evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))),
    )
    .toBe(true);
}

/** 允許出現在英文版的漢字：法規名稱、地名與標示了其他語言的元素 */
const ALLOWED = [/《[^》]*》/g, /騎楼|騎樓/g, /自転車道/g];

/** 畫面上看得到的文字、可及名稱與提示裡，含漢字或假名的片段 */
async function leakedText(page: Page): Promise<string[]> {
  const texts = await page.evaluate(() => {
    const found: string[] = [];
    const skip = (el: Element) => el.closest("script, style, [lang]:not(html)") !== null;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement!;
      if (!skip(parent)) found.push(walker.currentNode.textContent ?? "");
    }
    for (const el of document.querySelectorAll("[aria-label], [title], [placeholder], [alt]")) {
      if (skip(el)) continue;
      for (const name of ["aria-label", "title", "placeholder", "alt"]) {
        found.push(el.getAttribute(name) ?? "");
      }
    }
    for (const el of document.querySelectorAll("input")) found.push(el.value);
    found.push(document.title);
    return found;
  });
  return leaks(texts);
}

function leaks(texts: string[]): string[] {
  return texts.filter((text) =>
    /[\u3040-\u30ff\u3400-\u9fff]/.test(ALLOWED.reduce((s, re) => s.replace(re, ""), text)),
  );
}

async function expectNoSideScroll(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(client);
}

async function download(page: Page, button: string): Promise<string> {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: button }).click();
  return readFile(await (await pending).path(), "utf8");
}

test.describe("多語言", () => {
  for (const t of LANGS) {
    test(`${t.home} 的 lang、標題、canonical、hreflang 與 JSON-LD`, async ({ page }) => {
      await gotoLang(page, t);
      await expect(page.locator("html")).toHaveAttribute("lang", t.htmlLang);
      await expect(page).toHaveTitle(t.meta.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        t.meta.description,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}${t.home}`);
      for (const [lang, path] of [
        ["zh-Hant", ""],
        ["en", "/en"],
        ["ja", "/ja"],
        ["x-default", ""],
      ]) {
        const href = await page.locator(`link[hreflang="${lang}"]`).getAttribute("href");
        expect(href?.replace(/\/$/, "")).toBe(`${SITE}${path}`);
      }
      const data = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent())!,
      );
      expect(data).toMatchObject({ inLanguage: t.htmlLang, url: `${SITE}${t.home}` });
    });
  }

  test("sitemap 列出三個語言，未知前綴是 404", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain(`<loc>${SITE}/</loc>`);
    expect(xml).toContain(`<loc>${SITE}/en</loc>`);
    expect(xml).toContain(`<loc>${SITE}/ja</loc>`);
    expect(xml).toContain('hreflang="x-default"');
    for (const path of ["/fr", "/zh", "/fr/embed", "/en/nothing"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("只有三個嵌入頁可以被指定網站放進框架", async ({ request }) => {
    for (const path of ["/embed", "/en/embed", "/ja/embed"]) {
      const headers = (await request.get(path)).headers();
      expect(headers["content-security-policy"], path).toContain("https://kbs0830.com");
      expect(headers["x-frame-options"], path).toBeUndefined();
    }
    for (const path of ["/", "/en", "/ja", "/en/embed/x", "/fr/embed", "/embed/en"]) {
      const headers = (await request.get(path)).headers();
      expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
      expect(headers["x-frame-options"], path).toBe("DENY");
    }
  });

  test("切換語言保留查詢參數，不依瀏覽器語言轉址", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ locale: "ja-JP", baseURL });
    const page = await context.newPage();
    await page.goto("/?preset=khh-20m-after&std=jp&name=abc");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page.getByRole("region", { name: en.editor.region })).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname).toBe("/en");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      preset: "khh-20m-after",
      std: "jp",
      name: "abc",
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await context.close();
  });

  test("英文版沒有漏掉的中文，含匯出的 SVG", async ({ page }) => {
    await gotoLang(page, en, "?cmp=khh-20m-before&preset=khh-20m-after");
    await page.getByRole("button", { name: en.cases.toggle(8) }).click();
    await page.getByRole("button", { name: en.challenges.toggle(5) }).click();
    await page.getByText(en.params.summary).click();
    expect(await leakedText(page)).toEqual([]);

    await page.getByRole("button", { name: en.app.openModel }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await leakedText(page)).toEqual([]);
    await page.keyboard.press("Escape");

    const svg = await download(page, en.app.exportSvg);
    expect(leaks([svg])).toEqual([]);

    await page.getByRole("tab", { name: en.views.junction }).click();
    await expect(page.getByRole("region", { name: en.junction.conditions })).toBeVisible();
    expect(await leakedText(page)).toEqual([]);
  });

  test("英文嵌入頁與列印報告沒有中文", async ({ page }) => {
    await page.goto("/en/embed?preset=khh-20m-after");
    await expect(page.getByRole("link", { name: en.embed.openEditor })).toBeVisible();
    expect(await leakedText(page)).toEqual([]);

    await gotoLang(page, en, "?cmp=khh-20m-before&preset=khh-20m-after");
    await page.emulateMedia({ media: "print" });
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    expect(await leakedText(page)).toEqual([]);
  });

  for (const t of LANGS) {
    test(`${t.home} 不水平捲動，剖面圖文字不重疊，axe 無違規`, async ({ page }) => {
      for (const query of ["", "?w=40&s=sw:2,bf:0.75,bp:1.5,sc:2,ml:3,bs:3,ri:1.5,bs:3,ml:3,lt:2.7,ms:1.5,ac:2"]) {
        await gotoLang(page, t, query);
        await expectNoSideScroll(page);
        const overlaps = await page.evaluate((label) => {
          const region = document.querySelector(`[aria-label="${label}"]`)!;
          const boxes = [...region.querySelectorAll("svg text")]
            .filter((el) => el.textContent?.trim())
            .map((el) => ({ text: el.textContent!, box: el.getBoundingClientRect() }));
          return boxes.flatMap((a, i) =>
            boxes
              .slice(i + 1)
              .filter(
                (b) =>
                  Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 1.5 &&
                  Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 1.5,
              )
              .map((b) => `${a.text} / ${b.text}`),
          );
        }, t.app.diagramRegion);
        expect(overlaps).toEqual([]);
      }
      const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(result.violations).toEqual([]);
    });
  }
});

test("沒有設計參數時，分享預覽圖用正式網址而且打得開", async ({ request }) => {
  for (const path of ["/", "/en", "/ja", "/embed"]) {
    const html = await (await request.get(path)).text();
    for (const tag of ["og:image", "twitter:image"]) {
      const image = new RegExp(`(?:property|name)="${tag}" content="([^"]+)"`).exec(html)?.[1];
      const url = new URL(image!);
      expect(url.origin, `${path} ${tag}`).toBe("https://street.kbs0830.com");
      const response = await request.get(url.pathname);
      expect(response.headers()["content-type"], `${path} ${tag}`).toBe("image/png");
    }
  }
});
