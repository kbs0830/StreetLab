"use client";

import { useState } from "react";
import { CASE_BANDS, STREET_CASES, type CaseBandId, type StreetCase } from "@/domain/cases";
import { useT } from "@/i18n/context";

interface CaseLibraryProps {
  onLoad: (streetCase: StreetCase, side: "before" | "after") => void;
  onCompare: (streetCase: StreetCase) => void;
}

const BUTTON =
  "min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)";

export function CaseLibrary({ onLoad, onCompare }: CaseLibraryProps) {
  const t = useT().cases;
  const { caseText } = useT();
  const [open, setOpen] = useState(false);
  const [band, setBand] = useState<CaseBandId | "all">("all");
  const cases = STREET_CASES.filter((c) => band === "all" || c.band === band);

  return (
    <section aria-label={t.region} className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="case-library"
        className={BUTTON}
      >
        {t.toggle(STREET_CASES.length)}
      </button>
      {open && (
        <div
          id="case-library"
          className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4"
        >
          <p className="text-[11px] leading-relaxed text-(--muted)">
            {t.intro}
          </p>
          <div role="group" aria-label={t.filter} className="flex flex-wrap gap-2">
            {(["all", ...CASE_BANDS.map((b) => b.id)] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={band === id}
                onClick={() => setBand(id)}
                className={`min-h-9 rounded-sm border px-3 text-xs ${
                  band === id
                    ? "border-(--accent) bg-(--accent) text-(--bg)"
                    : "border-(--field-border) bg-(--bg) text-(--text)"
                }`}
              >
                {id === "all" ? t.all : t.bands[id]}
              </button>
            ))}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {cases.map((c) => (
              <li
                key={c.id}
                className="space-y-2 rounded-sm border border-(--border) bg-(--bg) p-3 text-xs"
              >
                <h3 className="font-medium">{caseText[c.id].title}</h3>
                <p className="font-mono text-[11px] text-(--accent)">
                  {c.after.rowWidthM} m · {t.schematic}
                </p>
                <p className="leading-relaxed text-(--muted)">{caseText[c.id].summary}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onLoad(c, "before")}
                    aria-label={t.loadBefore(caseText[c.id].title)}
                    className={BUTTON}
                  >
                    {t.before}
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoad(c, "after")}
                    aria-label={t.loadAfter(caseText[c.id].title)}
                    className={BUTTON}
                  >
                    {t.after}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompare(c)}
                    aria-label={t.compareLabel(caseText[c.id].title)}
                    className={BUTTON}
                  >
                    {t.compare}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
