/** 掛在子路徑時的前綴（例如 /street），由建置時的 BASE_PATH 決定；放在根目錄時是空字串 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** 正式站的網域；metadata、robots、sitemap 與結構化資料共用 */
const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_URL ?? "https://street.kbs0830.com";

/** 站內路徑（以 / 開頭）換成含前綴的完整網址；首頁不帶結尾斜線，與 Next.js 的轉址一致 */
export function siteUrl(path: string): string {
  return new URL(BASE_PATH && path === "/" ? BASE_PATH : `${BASE_PATH}${path}`, SITE_ORIGIN).href;
}
