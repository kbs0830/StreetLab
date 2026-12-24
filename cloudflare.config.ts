import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "streetlab",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-23",
    // DNS 與憑證由 Cloudflare 在部署時自動建立
    domains: ["street.kbs0830.com"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
