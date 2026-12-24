"use client";

import { useState } from "react";
import { CHALLENGES, evaluateChallenge, type Challenge } from "@/domain/challenges";
import type { StreetDesign } from "@/domain/types";
import { useT } from "@/i18n/context";

interface ChallengePanelProps {
  design: StreetDesign;
  active: Challenge | null;
  onStart: (challenge: Challenge) => void;
  onExit: () => void;
  onCopyLink: () => void;
}

const BUTTON =
  "min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)";

export function ChallengePanel({ design, active, onStart, onExit, onCopyLink }: ChallengePanelProps) {
  const t = useT().challenges;
  const [open, setOpen] = useState(false);
  const result = active ? evaluateChallenge(active, design) : null;

  return (
    <section aria-label={t.region} className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="challenge-list"
        className={BUTTON}
      >
        {t.toggle(CHALLENGES.length)}
      </button>
      {open && (
        <div
          id="challenge-list"
          className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4"
        >
          <p className="text-[11px] leading-relaxed text-(--muted)">
            {t.intro}
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {CHALLENGES.map((challenge, i) => (
              <li
                key={challenge.id}
                className="space-y-2 rounded-sm border border-(--border) bg-(--bg) p-3 text-xs"
              >
                <h3 className="font-medium">
                  {t.level(i + 1, t.list[challenge.id].title)}
                </h3>
                <p className="leading-relaxed text-(--muted)">{t.list[challenge.id].summary}</p>
                <button
                  type="button"
                  onClick={() => {
                    onStart(challenge);
                    setOpen(false);
                  }}
                  aria-label={t.startLabel(t.list[challenge.id].title)}
                  className={BUTTON}
                >
                  {t.start}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {active && result && (
        <div className="space-y-3 rounded-sm border border-(--accent) bg-(--surface) p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">{t.list[active.id].title}</h2>
            <p role="status" className="font-medium">
              {result.complete ? t.complete : t.running}{" "}
              {t.score(result.passed, result.results.length)}
            </p>
          </div>
          <ul className="space-y-1.5">
            {result.results.map((rule) => (
              <li key={t.rule(rule.label)} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`w-4 shrink-0 font-mono font-bold ${rule.ok ? "text-(--accent)" : "text-(--warn)"}`}
                >
                  {rule.ok ? "✓" : "✗"}
                </span>
                <span>
                  <span className="sr-only">{rule.ok ? t.passed : t.failed}</span>
                  {t.rule(rule.label)}
                  <span className="ml-2 font-mono text-(--muted)">{t.current(t.value(rule.value))}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-(--muted)">
            {t.footnote}
          </p>
          <div className="flex flex-wrap gap-2">
            {result.complete && (
              <button type="button" onClick={onCopyLink} className={BUTTON}>
                {t.copyLink}
              </button>
            )}
            <button type="button" onClick={() => onStart(active)} className={BUTTON}>
              {t.restart}
            </button>
            <button type="button" onClick={onExit} className={BUTTON}>
              {t.exit}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
