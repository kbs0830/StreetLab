import { siteUrl } from "./site";

/** hreflang 與 sitemap 共用；x-default 指向繁體中文版 */
export function languageAlternates(path: "" | "/embed" = "") {
  const at = (prefix: string) => siteUrl(`${prefix}${path}` || "/");
  return { "zh-Hant": at(""), en: at("/en"), ja: at("/ja"), "x-default": at("") };
}
