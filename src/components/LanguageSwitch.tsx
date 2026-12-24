"use client";

import { sitePath } from "@/app/site";
import { useSearchParams } from "next/navigation";
import { useT } from "@/i18n/context";

const LANGUAGES = [
  { home: "/", lang: "zh-Hant", label: "繁體中文" },
  { home: "/en", lang: "en", label: "English" },
  { home: "/ja", lang: "ja", label: "日本語" },
] as const;

/** 真正的連結（整頁載入，<html lang> 才會換），網址參數原樣帶過去 */
export function LanguageSwitch({ embed = false }: { embed?: boolean }) {
  const t = useT();
  const query = useSearchParams().toString();

  return (
    <nav aria-label={t.languageNav} className="flex flex-wrap gap-1.5">
      {LANGUAGES.map((item) => {
        const path = embed ? `${item.home === "/" ? "" : item.home}/embed` : item.home;
        const current = item.home === t.home;
        return (
          <a
            key={item.lang}
            href={query ? `${sitePath(path)}?${query}` : sitePath(path)}
            lang={item.lang}
            hrefLang={item.lang}
            aria-current={current ? "page" : undefined}
            className={`inline-flex min-h-8 items-center rounded-sm border px-2.5 text-xs ${
              current
                ? "border-(--accent) bg-(--accent-lt) text-(--text)"
                : "border-(--field-border) bg-(--bg) text-(--text) hover:border-(--accent)"
            }`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
