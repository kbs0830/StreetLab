import { defineConfig, devices } from "@playwright/test";

// 同時跑好幾份時用 E2E_PORT 錯開
const PORT = Number(process.env.E2E_PORT ?? 4331);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

// 測的是正式建置版：預設測 Next.js 版（先 `pnpm build`）；
// E2E_TARGET=worker 測要部署的 Cloudflare Worker 版（先 `pnpm build:vinext`）
const basePath = process.env.BASE_PATH ?? "";

const command =
  process.env.E2E_TARGET === "worker"
    ? `pnpm exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`
    : `pnpm exec next start -H 127.0.0.1 -p ${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // 其他測試都從根目錄開頁；掛在子路徑的建置只跑專屬的那一份
  testMatch: basePath ? "base-path.spec.ts" : undefined,
  testIgnore: basePath ? undefined : "base-path.spec.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  workers: 4,
  reporter: [[isCI ? "github" : "list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "zh-TW",
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-1440",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-375",
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
  ],
  webServer: {
    command,
    url: BASE_URL + basePath,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
