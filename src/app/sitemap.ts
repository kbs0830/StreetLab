import type { MetadataRoute } from "next";
import { languageAlternates } from "./languages";
import { SITE_URL } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = languageAlternates("", new URL(SITE_URL).origin);
  // origin 後面接空字串時補上結尾斜線，與 canonical 一致
  const home = new URL("/", SITE_URL).href;
  languages["zh-Hant"] = home;
  languages["x-default"] = home;
  return [home, languages.en, languages.ja].map((url) => ({ url, alternates: { languages } }));
}
