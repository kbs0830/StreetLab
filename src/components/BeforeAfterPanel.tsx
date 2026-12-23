"use client";

import { compareMetrics } from "@/domain/compare";
import { STREET_PRESETS } from "@/domain/presets";
import type { StreetDesign, StreetMetrics } from "@/domain/types";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

interface BeforeAfterPanelProps {
  baselineId: string;
  onBaselineChange: (id: string) => void;
  baselineDesign: StreetDesign;
  baselineMetrics: StreetMetrics;
  currentDesign: StreetDesign;
  currentMetrics: StreetMetrics;
}

function fmtSigned(value: number, unit: string): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value}${unit}`;
}

export function BeforeAfterPanel({
  baselineId,
  onBaselineChange,
  baselineDesign,
  baselineMetrics,
  currentDesign,
  currentMetrics,
}: BeforeAfterPanelProps) {
  const delta = compareMetrics(baselineMetrics, currentMetrics);

  return (
    <section
      aria-label="改善前後對照模式"
      className="rounded-sm border border-(--accent) bg-(--surface) p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">改善前後對照 · Before / After</h2>
          <p className="text-xs text-(--muted)">
            固定對照基準，量化目前編輯斷面帶來的運人效率與安全改善
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <span className="text-(--muted)">對照基準（Before）</span>
          <select
            value={baselineId}
            onChange={(e) => onBaselineChange(e.target.value)}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-2.5 text-xs text-(--text)"
          >
            {STREET_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.region}] {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* 4 Delta KPI Tiles */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5">
          <dt className="text-[11px] text-(--muted)">總運人量變化</dt>
          <dd
            className={`mt-1 font-mono text-lg font-medium ${
              delta.capacityDelta >= 0 ? "text-(--accent)" : "text-(--warn)"
            }`}
          >
            {delta.capacityDelta >= 0 ? "+" : ""}
            {delta.capacityDelta.toLocaleString()}
          </dd>
          <p className="text-[11px] font-mono text-(--muted)">
            {delta.capacityPct !== null
              ? `${delta.capacityPct >= 0 ? "+" : ""}${delta.capacityPct}%`
              : "—"}
          </p>
        </div>

        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5">
          <dt className="text-[11px] text-(--muted)">高齡過街時間變化</dt>
          <dd
            className={`mt-1 font-mono text-lg font-medium ${
              delta.seniorCrossingDeltaS <= 0 ? "text-(--accent)" : "text-(--warn)"
            }`}
          >
            {fmtSigned(delta.seniorCrossingDeltaS, "s")}
          </dd>
          <p className="text-[11px] font-mono text-(--muted)">
            {baselineMetrics.crossingTimeSeniorS}s → {currentMetrics.crossingTimeSeniorS}s
          </p>
        </div>

        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5">
          <dt className="text-[11px] text-(--muted)">實體人行道變化</dt>
          <dd
            className={`mt-1 font-mono text-lg font-medium ${
              delta.physicalSidewalkDeltaM >= 0 ? "text-(--accent)" : "text-(--warn)"
            }`}
          >
            {fmtSigned(delta.physicalSidewalkDeltaM, "m")}
          </dd>
          <p className="text-[11px] font-mono text-(--muted)">
            {baselineMetrics.physicalSidewalkWidthM}m → {currentMetrics.physicalSidewalkWidthM}m
          </p>
        </div>

        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5">
          <dt className="text-[11px] text-(--muted)">安全警告數變化</dt>
          <dd
            className={`mt-1 font-mono text-lg font-medium ${
              delta.warningCountDelta <= 0 ? "text-(--accent)" : "text-(--warn)"
            }`}
          >
            {fmtSigned(delta.warningCountDelta, " 項")}
          </dd>
          <p className="text-[11px] font-mono text-(--muted)">
            {baselineMetrics.diagnostics.filter((d) => d.severity !== "info").length} →{" "}
            {currentMetrics.diagnostics.filter((d) => d.severity !== "info").length} 項
          </p>
        </div>
      </dl>

      {/* Side-by-side compact SVG cross sections */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-sm border border-(--border) bg-(--bg) p-3 min-w-0 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-(--muted)">BEFORE</span>
            <span className="font-medium">{baselineDesign.name}</span>
          </div>
          <div role="region" aria-label="改善前斷面圖（可左右捲動）" tabIndex={0} className="overflow-x-auto">
            <StreetCrossSectionSvg design={baselineDesign} compact />
          </div>
        </div>

        <div className="rounded-sm border border-(--accent) bg-(--bg) p-3 min-w-0 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-(--accent)">AFTER（編輯中）</span>
            <span className="font-medium">{currentDesign.name}</span>
          </div>
          <div role="region" aria-label="改善後斷面圖（可左右捲動）" tabIndex={0} className="overflow-x-auto">
            <StreetCrossSectionSvg design={currentDesign} compact />
          </div>
        </div>
      </div>
    </section>
  );
}
