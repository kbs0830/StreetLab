import { NextResponse, type NextRequest } from "next/server";

/**
 * 每次請求產生 nonce，只有帶 nonce 的行內 script 能執行；其餘安全標頭在 next.config.ts。
 * style-src 需要 unsafe-inline：進度條與 SVG 用到 style 屬性。
 */
/** 只有嵌入頁能被框住，而且只限本站與主站；路徑要完全相符 */
const EMBED_PATHS: ReadonlySet<string> = new Set(["/embed", "/en/embed", "/ja/embed"]);
const EMBED_ANCESTORS = "'self' https://kbs0830.com https://www.kbs0830.com";

export function proxy(request: NextRequest) {
  const embeddable = EMBED_PATHS.has(request.nextUrl.pathname);
  const nonce = btoa(crypto.randomUUID());
  // React 開發模式用 eval 還原錯誤堆疊，正式建置不需要
  const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${devEval}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${embeddable ? EMBED_ANCESTORS : "'none'"}`,
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  // X-Frame-Options 沒有「允許特定網站」的寫法，嵌入頁只能不送
  if (!embeddable) response.headers.set("X-Frame-Options", "DENY");
  return response;
}

export const config = {
  // 設了 basePath 時，第二條不會涵蓋首頁本身（/street），要另外列出 "/"
  matcher: ["/", "/((?!_next/static|_next/image|favicon.ico).*)"],
};
