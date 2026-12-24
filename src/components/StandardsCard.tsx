"use client";

import { parseAsString, useQueryState } from "nuqs";
import { checkStandard, parseStandard, STANDARD_IDS, type Verdict } from "@/domain/standards";
import type { StreetDesign } from "@/domain/types";
import { useT } from "@/i18n/context";

const TONE: Record<Verdict, string> = {
  met: "border-(--accent) bg-(--accent-lt)",
  "not-met": "border-(--warn) bg-(--warn-lt)",
  "not-comparable": "border-(--border) bg-(--bg)",
};

export function StandardsCard({ design }: { design: StreetDesign }) {
  const t = useT().standards;
  const [param, setParam] = useQueryState("std", parseAsString.withOptions({ history: "replace" }));
  const standard = parseStandard(param);

  return (
    <section
      aria-label={t.region}
      className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-medium">{t.heading}</h2>
          <p className="text-xs text-(--muted)">{t.intro}</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-(--muted)">
          <span>{t.select}</span>
          <select
            value={standard}
            onChange={(e) => {
              const next = parseStandard(e.target.value);
              void setParam(next === "tw" ? null : next);
            }}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-2.5 text-xs text-(--text)"
          >
            {STANDARD_IDS.map((id) => (
              <option key={id} value={id}>
                {t.names[id]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {checkStandard(standard, design).map((check) => {
          const source = t.sources[standard][check.item];
          return (
            <li
              key={check.item}
              data-check={check.item}
              data-verdict={check.verdict}
              className={`space-y-1.5 rounded-sm border p-3 text-xs ${TONE[check.verdict]}`}
            >
              <h3 className="font-medium">{t.items[check.item]}</h3>
              <p className="font-medium">
                {t.verdicts[check.verdict]}
                {check.widthM !== null && (
                  <span className="ml-2 font-mono text-[11px] font-normal">
                    {t.narrowest(check.widthM)}
                  </span>
                )}
              </p>
              <p>{t.reasons[check.reason]}</p>
              <p className="text-(--muted)">
                {t.requirementLabel}: {t.requirement[standard][check.item]}
              </p>
              {check.url && (
                <>
                  <p className="text-(--muted)">
                    {t.sourceLabel}: {source}
                  </p>
                  <a
                    href={check.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t.openSourceLabel(source)}
                    className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-(--accent)"
                  >
                    {t.openSource}
                  </a>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] leading-relaxed text-(--muted)">{t.note}</p>
    </section>
  );
}
