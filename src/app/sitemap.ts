import type { MetadataRoute } from "next";
import { languageAlternates } from "./languages";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = languageAlternates();
  return [languages["zh-Hant"], languages.en, languages.ja].map((url) => ({
    url,
    alternates: { languages },
  }));
}
