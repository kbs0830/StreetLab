"use client";

import { useState } from "react";
import {
  CROWN_RADIUS_M,
  evaluateClimate,
  MIN_PLANTING_WIDTH_M,
  REFUGE_GREEN_FRACTION,
} from "@/domain/climate";
import type { StreetDesign } from "@/domain/types";
import { useT } from "@/i18n/context";

export function ClimateCard({ design }: { design: StreetDesign }) {
  const t = useT().climate;
  const [permeableSidewalk, setPermeableSidewalk] = useState(false);
  const climate = evaluateClimate(design, { permeableSidewalk });

  return (
    <section
      aria-label={t.region}
      className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5"
    >
      <h2 className="text-sm font-medium">{t.heading}</h2>
      <dl className="grid grid-cols-3 gap-3">
        {[
          {
            label: t.shade,
            value: climate.shadePct === null ? "—" : `${climate.shadePct}%`,
          },
          { label: t.permeable, value: `${climate.permeablePct}%` },
          { label: t.paved, value: `${climate.pavedPct}%` },
        ].map((item) => (
          <div key={item.label} className="rounded-sm border border-(--border) bg-(--bg) p-3">
            <dt className="text-[11px] text-(--muted)">{item.label}</dt>
            <dd className="mt-1 font-mono text-lg font-medium">{item.value}</dd>
          </div>
        ))}
      </dl>
      <label className="flex min-h-8 items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={permeableSidewalk}
          onChange={(e) => setPermeableSidewalk(e.target.checked)}
          className="size-6 shrink-0 accent-(--accent)"
        />
        {t.permeableSidewalk}
      </label>
      <p className="text-[11px] leading-relaxed text-(--muted)">
        {t.note(MIN_PLANTING_WIDTH_M, CROWN_RADIUS_M, REFUGE_GREEN_FRACTION * 100)}
      </p>
    </section>
  );
}
