import type { Metadata, Viewport } from "next";
import { evaluateStreet } from "@/domain/metrics";
import { parseOgDesign } from "@/domain/og-model";
import { displayName } from "@/i18n/names";
import type { Dict } from "@/i18n/zh";
import { languageAlternates } from "../languages";
import { siteUrl } from "../site";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0d" },
  ],
};

export function siteMetadata(t: Dict): Metadata {
  return {
    metadataBase: new URL(siteUrl("/")),
    title: t.meta.title,
    description: t.meta.description,
    // 圖檔在路由群組外面，Next.js 自動產生的網址不會套用上面的 metadataBase，會變成 localhost
    openGraph: { images: [{ url: siteUrl("/opengraph-image"), width: 1200, height: 630 }] },
  };
}

/**
 * 分享的設計連結換成專屬 OG 圖；沒有有效參數時沿用 opengraph-image.tsx。
 * 讀 searchParams 會讓首頁改為每次請求動態算繪。
 */
export async function homeMetadata(t: Dict, searchParams: SearchParams): Promise<Metadata> {
  const base: Metadata = { alternates: { canonical: siteUrl(t.home), languages: languageAlternates() } };
  const { w, s, name, preset } = await searchParams;
  const og = parseOgDesign(w, s, name, preset);
  if (!og) return base;

  const metrics = evaluateStreet(og.design);
  const title = t.meta.ogTitle(displayName(t, og.design.name), og.design.rowWidthM);
  const description = t.meta.ogDescription(
    metrics.capacityPph.total.toLocaleString(t.locale),
    metrics.crossingTimeSeniorS,
    metrics.physicalSidewalkWidthM,
  );
  const images = [{ url: siteUrl(`/og?${og.query}`), width: 1200, height: 630, alt: title }];

  return {
    ...base,
    openGraph: { title, description, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function embedMetadata(t: Dict): Metadata {
  const prefix = t.home === "/" ? "" : t.home;
  return {
    title: t.meta.embedTitle,
    robots: { index: false, follow: true },
    alternates: { canonical: siteUrl(`${prefix}/embed`), languages: languageAlternates("/embed") },
  };
}
