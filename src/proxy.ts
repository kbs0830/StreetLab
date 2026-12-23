import { NextResponse, type NextRequest } from "next/server";

/**
 * 每次請求產生 nonce，只有帶 nonce 的行內 script 能執行；其餘安全標頭在 next.config.ts。
 * style-src 需要 unsafe-inline：進度條與 SVG 用到 style 屬性。
 */
export function proxy(request: NextRequest) {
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
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
