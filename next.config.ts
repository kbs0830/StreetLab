import type { NextConfig } from "next";

// Content-Security-Policy 需要每次請求不同的 nonce，在 src/proxy.ts 設定。
// X-Frame-Options 也在那裡（/embed 要例外），這裡只補 proxy 不經手的路徑。
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

// 掛在別的網域底下時設定，例如 BASE_PATH=/street；不設就是放在根目錄
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  basePath,
  // 在自己的電腦上常駐時用精簡的獨立輸出，不必帶整包 node_modules
  output: basePath ? "standalone" : undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  typedRoutes: true,
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    ...["/_next/:path*", "/favicon.ico"].map((source) => ({
      source,
      headers: [{ key: "X-Frame-Options", value: "DENY" }],
    })),
  ],
};

export default nextConfig;
