import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { StreetLabApp } from "@/components/StreetLabApp";
import { evaluateStreet } from "@/domain/metrics";
import { parseOgDesign } from "@/domain/og-model";
import { SITE_URL } from "./site";

// `<` 跳脫掉，內容裡就不可能出現 </script>
const JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "StreetLab · 台灣人本街道斷面實驗室",
  url: new URL("/", SITE_URL).href,
  description:
    "互動式台灣街道路權分配與人本交通試算：每小時運人量（雙向合計）、行人服務水準與台灣／日本／荷蘭街道對照。",
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  inLanguage: "zh-Hant",
  isAccessibleForFree: true,
  author: { "@type": "Person", name: "PINGWEI LI" },
}).replaceAll("<", "\\u003c");

/**
 * 分享的設計連結換成專屬 OG 圖；沒有有效參數時沿用 opengraph-image.tsx。
 * 讀 searchParams 會讓 `/` 改為每次請求動態算繪。
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { w, s, name, preset } = await searchParams;
  const og = parseOgDesign(w, s, name, preset);
  if (!og) return {};

  const metrics = evaluateStreet(og.design);
  const title = `${og.design.name}（${og.design.rowWidthM} m）· StreetLab`;
  const description = `估算運人量（雙向合計）${metrics.capacityPph.total.toLocaleString("en-US")} 人／小時，高齡者過街 ${metrics.crossingTimeSeniorS} 秒，實體人行道 ${metrics.physicalSidewalkWidthM} m。`;
  const images = [{ url: `/og?${og.query}`, width: 1200, height: 630, alt: title }];

  return {
    openGraph: { title, description, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function HomePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main>
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON_LD }}
      />
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 py-16 text-xs text-(--muted)">
            載入街道斷面實驗室中…
          </div>
        }
      >
        <StreetLabApp />
      </Suspense>
    </main>
  );
}
