/**
 * 舊網址 street.kbs0830.com 轉到新位置，保留路徑與分享連結的參數。
 * 先用 302；確認新位置穩定後再改成 301，瀏覽器會長期記住 301，改錯很難收回。
 */
const TARGET = "https://traffic.kbs0830.com/street";

const worker = {
  fetch(request: Request): Response {
    const { pathname, search } = new URL(request.url);
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${TARGET}${pathname === "/" ? "" : pathname}${search}`,
        "Cache-Control": "no-store",
      },
    });
  },
};

export default worker;
