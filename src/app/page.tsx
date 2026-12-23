import type { Metadata } from "next";
import { Suspense } from "react";
import { StreetLabApp } from "@/components/StreetLabApp";
import { evaluateStreet } from "@/domain/metrics";
import { parseOgDesign } from "@/domain/og-model";

/**
 * 分享的設計連結換成專屬 OG 圖；沒有有效參數時沿用 opengraph-image.tsx。
 * 讀 searchParams 會讓 `/` 改為每次請求動態算繪。
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { w, s, name } = await searchParams;
  const og = parseOgDesign(w, s, name);
  if (!og) return {};

  const metrics = evaluateStreet(og.design);
  const title = `${og.design.name}（${og.design.rowWidthM} m）· StreetLab`;
  const description = `估算運人量（雙向合計）${metrics.capacityPphpd.total.toLocaleString("en-US")} 人／小時，高齡者過街 ${metrics.crossingTimeSeniorS} 秒，實體人行道 ${metrics.physicalSidewalkWidthM} m。`;
  const images = [{ url: `/og?${og.query}`, width: 1200, height: 630, alt: title }];

  return {
    openGraph: { title, description, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function HomePage() {
  return (
    <main>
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
