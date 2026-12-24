import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import type { Dict } from "@/i18n/zh";
import { SITE_URL } from "../site";

export async function HomePage({ t, children }: { t: Dict; children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  // `<` 跳脫掉，內容裡就不可能出現 </script>
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t.meta.title,
    url: new URL(t.home, SITE_URL).href,
    inLanguage: t.htmlLang,
    description: t.meta.description,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    author: { "@type": "Person", name: "PINGWEI LI" },
  }).replaceAll("<", "\\u003c");

  return (
    <main>
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 py-16 text-xs text-(--muted)">{t.loading}</div>
        }
      >
        {children}
      </Suspense>
    </main>
  );
}
