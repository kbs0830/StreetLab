import { headers } from "next/headers";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { THEME_INIT_SCRIPT } from "@/components/theme";
import "../globals.css";

/** 三個語系各有自己的 root layout，差別只有 <html lang> */
export async function RootDocument({
  htmlLang,
  children,
}: {
  htmlLang: string;
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // 下面的 script 會在 React 接手前先寫入 data-theme
    <html lang={htmlLang} suppressHydrationWarning>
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
