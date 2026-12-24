"use client";

import { useState } from "react";
import { evaluateStreet, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { StreetDesign } from "@/domain/types";
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";
import { LanguageSwitch } from "./LanguageSwitch";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

interface EmbedViewProps {
  design: StreetDesign;
  /** 沒有可比較的基準時為 null，不顯示切換鈕 */
  before: StreetDesign | null;
  editorHref: string;
  notices: readonly ("unknownPreset" | "invalidQuery" | "invalidBaseline")[];
}

export function EmbedView({ design, before, editorHref, notices }: EmbedViewProps) {
  const [side, setSide] = useState<"before" | "after">("after");
  const shown = side === "before" && before ? before : design;
  const metrics = evaluateStreet(shown);

  const t = useT();
  const e = t.embed;

  const kpis = [
    {
      label: e.capacity,
      value: e.capacityValue(metrics.capacityPph.total.toLocaleString(t.locale)),
      detail: e.capacityDetail,
    },
    {
      label: e.senior,
      value: e.seconds(metrics.crossingTimeSeniorS),
      detail: e.seniorDetail(metrics.maxContinuousCrossingM, SENIOR_WALK_SPEED_MPS),
    },
    {
      label: e.los,
      value: metrics.pedestrianLos,
      detail: e.losDetail(metrics.sides.left.los, metrics.sides.right.los),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="min-w-0 text-sm font-medium wrap-anywhere">
          {displayName(t, shown.name)}
          <span className="ml-2 font-mono text-xs font-normal text-(--muted)">
            {shown.rowWidthM} m
          </span>
        </h1>
        {before && (
          <div role="group" aria-label={e.toggle} className="flex gap-1.5">
            {(["before", "after"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={side === value}
                onClick={() => setSide(value)}
                className={`min-h-9 rounded-sm border px-3 text-xs ${
                  side === value
                    ? "border-(--accent) bg-(--accent) text-(--bg)"
                    : "border-(--field-border) bg-(--bg) text-(--text)"
                }`}
              >
                {value === "before" ? t.compare.beforeTab : t.compare.afterTab}
              </button>
            ))}
          </div>
        )}
      </div>

      <LanguageSwitch embed />

      {notices.map((id) => (
        <p
          key={id}
          className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3 py-2 text-xs"
        >
          {t.notices[id]}
        </p>
      ))}

      <div className="rounded-sm border border-(--border) bg-(--bg) p-2">
        <StreetCrossSectionSvg design={shown} className="max-md:hidden" />
        <StreetCrossSectionSvg design={shown} layout="narrow" className="md:hidden" />
      </div>

      <dl aria-live="polite" className="grid gap-2 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-sm border border-(--border) bg-(--surface) p-3">
            <dt className="text-[11px] text-(--muted)">{kpi.label}</dt>
            <dd className="font-mono text-lg font-medium">{kpi.value}</dd>
            <dd className="text-[11px] text-(--muted)">{kpi.detail}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="max-w-xl text-[11px] leading-relaxed text-(--muted)">
          {e.credit(t.disclaimer)}
        </p>
        <a
          href={editorHref}
          target="_blank"
          rel="noopener"
          className="ml-auto inline-flex min-h-10 items-center rounded-sm border border-(--accent) px-3 text-xs font-medium text-(--accent)"
        >
          {e.openEditor}
          <span aria-hidden="true" className="ml-1">
            ↗
          </span>
        </a>
      </div>
    </div>
  );
}
