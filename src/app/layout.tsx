import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { THEME_INIT_SCRIPT } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://street.kbs0830.com",
  ),
  title: "StreetLab · 台灣人本街道斷面實驗室",
  description:
    "互動式台灣街道路權分配與人本交通試算：每小時運人量（雙向合計）、行人服務水準與台灣／日本／荷蘭街道對照。",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0d" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // 下面的 script 會在 React 接手前先寫入 data-theme
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          // 瀏覽器會把 DOM 上的 nonce 屬性清空，與伺服器輸出必然不同
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-svh antialiased">
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}
