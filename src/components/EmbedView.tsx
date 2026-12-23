"use client";

import { useState } from "react";
import { DISCLAIMER } from "@/domain/disclaimer";
import { evaluateStreet, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { StreetDesign } from "@/domain/types";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

interface EmbedViewProps {
  design: StreetDesign;
  /** 沒有可比較的基準時為 null，不顯示切換鈕 */
  before: StreetDesign | null;
  editorHref: string;
  notices: readonly string[];
}

export function EmbedView({ design, before, editorHref, notices }: EmbedViewProps) {
  const [side, setSide] = useState<"before" | "after">("after");
  const shown = side === "before" && before ? before : design;
  const metrics = evaluateStreet(shown);

  const kpis = [
    {
      label: "運人容量（雙向合計）",
      value: `${metrics.capacityPph.total.toLocaleString("en-US")} 人／時`,
      detail: "估算值 · 模型假設（未查證）",
    },
    {
      label: "高齡者過街秒數",
      value: `${metrics.crossingTimeSeniorS} 秒`,
      detail: `${metrics.maxContinuousCrossingM} m ÷ ${SENIOR_WALK_SPEED_MPS} m/s · 高齡速率為模型假設（未查證）`,
    },
    {
      label: "行人服務水準 LOS",
      value: metrics.pedestrianLos,
      detail: `左 ${metrics.sides.left.los}・右 ${metrics.sides.right.los} · 行人需求量為模型假設（未查證）`,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="min-w-0 text-sm font-medium wrap-anywhere">
          {shown.name}
          <span className="ml-2 font-mono text-xs font-normal text-(--muted)">
            {shown.rowWidthM} m
          </span>
        </h1>
        {before && (
          <div role="group" aria-label="改善前後切換" className="flex gap-1.5">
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
                {value === "before" ? "改善前 Before" : "改善後 After"}
              </button>
            ))}
          </div>
        )}
      </div>

      {notices.map((text) => (
        <p
          key={text}
          className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3 py-2 text-xs"
        >
          {text}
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
          StreetLab · PINGWEI LI。{DISCLAIMER}
        </p>
        <a
          href={editorHref}
          target="_blank"
          rel="noopener"
          className="ml-auto inline-flex min-h-10 items-center rounded-sm border border-(--accent) px-3 text-xs font-medium text-(--accent)"
        >
          在 StreetLab 開啟完整編輯器
          <span aria-hidden="true" className="ml-1">
            ↗
          </span>
        </a>
      </div>
    </div>
  );
}
