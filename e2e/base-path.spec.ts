import { expect, test } from "@playwright/test";
import { designName, editor, waitForApp } from "./helpers";

// 先用同一個 BASE_PATH 建置，再跑 `BASE_PATH=/street pnpm test:e2e`
const BASE = process.env.BASE_PATH ?? "";
const DESIGN = "w=20&s=sw:2.5,ml:3,ml:3,sw:3";

test("所有請求都留在子路徑底下，沒有失敗的資源", async ({ page, baseURL }) => {
  const outside: string[] = [];
  const failed: string[] = [];
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin !== baseURL) return;
    if (url.pathname !== BASE && !url.pathname.startsWith(`${BASE}/`)) outside.push(url.pathname);
    if (response.status() >= 400) failed.push(`${response.status()} ${url.pathname}`);
  });
  await page.goto(BASE);
  await waitForApp(page);
  await page.getByRole("tab", { name: "路口安全檢視" }).click();
  // 寬螢幕與手機各有一張圖，只會顯示其中一張
  await expect(
    page.getByRole("img", { name: /^路口平面圖/ }).filter({ visible: true }),
  ).toBeVisible();
  expect(outside).toEqual([]);
  expect(failed).toEqual([]);
});

test("編輯後網址留在子路徑，重新整理還在；報告的網址也正確", async ({ page, baseURL }) => {
  await page.goto(`${BASE}?${DESIGN}`);
  await waitForApp(page);
  await designName(page).fill("子路徑測試");
  await designName(page).press("Enter");
  await expect(page).toHaveURL((url) => url.pathname === BASE && url.searchParams.has("name"));
  await page.reload();
  await waitForApp(page);
  await expect(editor(page).locator("[data-segment-id]")).toHaveCount(4);
  await expect(designName(page)).toHaveValue("子路徑測試");
  await page.getByRole("button", { name: "列印／PDF 報告" }).click();
  await expect(page.locator("[data-print-report] .report-footer .report-url")).toContainText(
    `${baseURL}${BASE}?`,
  );
});

test("結尾斜線轉址時保留分享參數", async ({ request }) => {
  const response = await request.get(`${BASE}/?${DESIGN}`, { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  const target = new URL(response.headers().location!, "http://localhost");
  expect(target.pathname).toBe(BASE);
  expect(target.searchParams.get("s")).toBe("sw:2.5,ml:3,ml:3,sw:3");
});

test("帶 nonce 的 HTML 不可快取，每次的 nonce 都不同", async ({ request }) => {
  const nonces = new Set<string>();
  for (const path of [BASE, BASE, `${BASE}/embed`, `${BASE}?${DESIGN}`]) {
    const headers = (await request.get(path)).headers();
    expect(headers["cache-control"], path).toContain("no-store");
    nonces.add(/'nonce-([^']+)'/.exec(headers["content-security-policy"] ?? "")![1]!);
  }
  expect(nonces.size).toBe(4);
});

test("只有嵌入頁可以被框住", async ({ request }) => {
  for (const path of ["/embed", "/en/embed", "/ja/embed"]) {
    const embed = (await request.get(BASE + path)).headers();
    expect(embed["x-frame-options"], path).toBeUndefined();
    expect(embed["content-security-policy"], path).toContain("https://kbs0830.com");
  }
  for (const path of [BASE, `${BASE}/en`, `${BASE}/embedded`, `${BASE}/embed/x`]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
  }
});

test("分享預覽圖、sitemap、嵌入頁連結的網址都含子路徑", async ({ page, request }) => {
  for (const query of ["", `?${DESIGN}`]) {
    const html = await (await request.get(`${BASE}${query}`)).text();
    const image = /property="og:image" content="([^"]+)"/.exec(html)![1]!.replaceAll("&amp;", "&");
    const url = new URL(image);
    expect(url.hostname).not.toBe("localhost");
    expect(url.pathname).toMatch(new RegExp(`^${BASE}/(og|opengraph-image)`));
    const response = await request.get(url.pathname + url.search);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
  const sitemap = await (await request.get(`${BASE}/sitemap.xml`)).text();
  for (const path of ["", "/en", "/ja"]) {
    expect(sitemap).toMatch(new RegExp(`<loc>https://[^/]+${BASE}${path}</loc>`));
  }
  await page.goto(`${BASE}/embed?${DESIGN}`);
  const link = page.getByRole("link", { name: /開啟完整編輯器/ });
  await expect(link).toHaveAttribute("href", new RegExp(`^${BASE}\\?`));
});

test("切換語言留在子路徑並保留設計；canonical 與 hreflang 也含子路徑", async ({ page }) => {
  await page.goto(`${BASE}?${DESIGN}`);
  await waitForApp(page);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL((url) => url.pathname === `${BASE}/en` && url.searchParams.has("s"));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new RegExp(`^https://[^/]+${BASE}/en$`),
  );
  for (const [lang, path] of [["zh-Hant", ""], ["ja", "/ja"]] as const) {
    await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute(
      "href",
      new RegExp(`^https://[^/]+${BASE}${path}$`),
    );
  }
});
