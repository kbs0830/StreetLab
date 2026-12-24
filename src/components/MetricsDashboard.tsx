"use client";

import { computeModeEfficiency } from "@/domain/compare";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { ModelParams } from "@/domain/model-params";
import type { RuleId } from "@/domain/rules";
import type { StreetDesign, StreetMetrics } from "@/domain/types";
import { useT } from "@/i18n/context";
import { diagnosticText } from "@/i18n/diagnostic";
import { ModelParamsPanel } from "./ModelParamsPanel";

interface MetricsDashboardProps {
  design: StreetDesign;
  metrics: StreetMetrics;
  params: ModelParams;
  onParamsChange: (params: ModelParams) => void;
  onOpenModel: (ruleId?: RuleId) => void;
}

export function MetricsDashboard({
  design,
  metrics,
  params,
  onParamsChange,
  onOpenModel,
}: MetricsDashboardProps) {
  const t = useT();
  const m = t.metrics;
  const n = (value: number) => value.toLocaleString(t.locale);
  const { peakPedFlowPph } = params;
  const modeRows = computeModeEfficiency(design.segments, metrics);
  const clean = metrics.diagnostics.every((d) => d.severity === "pass");

  return (
    <section aria-label={m.region} className="grid gap-6 lg:grid-cols-12">
      {/* Left 7 cols: Headline KPIs + Space vs Capacity Efficiency */}
      <div className="space-y-6 lg:col-span-7">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">{m.capacity}</dt>
            <dd className="mt-1 font-mono text-xl font-medium text-(--accent)">
              {n(metrics.capacityPph.total)}
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">{m.peoplePerHour}</dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              {m.peakDirection(n(metrics.peakDirectionPphpd))}
            </dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">{m.physicalSidewalk}</dt>
            <dd className="mt-1 font-mono text-xl font-medium">
              {metrics.physicalSidewalkWidthM.toFixed(2)}m
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              {m.allPedestrian(metrics.pedestrianWidthM.toFixed(2))}
            </dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">{m.seniorCrossing}</dt>
            <dd className="mt-1 font-mono text-xl font-medium">
              {metrics.crossingTimeSeniorS}s
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              {m.adultCrossing(metrics.crossingTimeAdultS, metrics.maxContinuousCrossingM)}
            </dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">{m.los}</dt>
            <dd
              className={`mt-1 font-mono text-xl font-medium ${
                metrics.pedestrianLos === "F" || metrics.pedestrianLos === "E"
                  ? "text-(--warn)"
                  : "text-(--accent)"
              }`}
            >
              LOS {metrics.pedestrianLos}
            </dd>
            {(["left", "right"] as const).map((side) => (
              <dd key={side} className="mt-0.5 text-[11px] text-(--muted)">
                {m.side(side, metrics.sides[side].los, metrics.sides[side].effectiveWidthM)}
              </dd>
            ))}
          </div>
        </dl>

        {/* Space share vs People capacity share */}
        <div className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium">{m.efficiencyHeading}</h2>
              <p className="text-xs text-(--muted)">
                {m.efficiencyNote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenModel()}
              className="min-h-9 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs text-(--text) hover:border-(--accent)"
            >
              {m.openFormulas}
            </button>
          </div>

          <div className="space-y-4">
            {modeRows.map((row) => (
              <div key={row.group} className="space-y-1.5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{m.modes[row.group]}</span>
                  <span className="font-mono text-[11px] text-(--muted)">
                    {m.modeWidth(row.widthM, row.widthSharePct)}{" "}
                    <strong className="text-(--text)">
                      {m.modeCapacity(n(row.capacityPph), row.capacitySharePct)}
                    </strong>
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] text-(--muted)">{m.widthShare}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--bg) border border-(--border)">
                      <div
                        style={{ width: `${row.widthSharePct}%` }}
                        className="h-full bg-(--muted) opacity-65"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] text-(--muted)">{m.capacityShare}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--bg) border border-(--border)">
                      <div
                        style={{ width: `${row.capacitySharePct}%` }}
                        className="h-full bg-(--accent)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Peak Pedestrian Demand Slider */}
          <div className="border-t border-(--border) pt-4">
            <label className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-(--muted)">
                {m.demandHint}
              </span>
              <span className="font-mono font-medium">
                {m.demandValue(n(peakPedFlowPph), metrics.pedestrianLos)}
              </span>
            </label>
            <input
              type="range"
              min={200}
              max={2400}
              step={100}
              value={peakPedFlowPph}
              onChange={(e) =>
                onParamsChange({ ...params, peakPedFlowPph: Number(e.target.value) })
              }
              aria-label={m.demandLabel}
              className="mt-2 w-full accent-(--accent)"
            />
          </div>

          <ModelParamsPanel params={params} onChange={onParamsChange} />
        </div>
      </div>

      {/* Right 5 cols: Diagnostics & Crossing safety */}
      <div className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-4 lg:col-span-5">
        <div>
          <h2 className="text-sm font-medium">{m.diagnosticsHeading}</h2>
          <p className="text-xs text-(--muted)">
            {m.diagnosticsNote}
          </p>
          <p className="mt-1 text-[11px] text-(--muted)">{t.disclaimer}</p>
        </div>

        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-(--muted)">{m.maxCrossing}</span>
            <span className="font-mono font-medium">
              {metrics.maxContinuousCrossingM.toFixed(2)} m
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--muted)">{m.fireClear}</span>
            <span className="font-mono font-medium">{metrics.fireClearWidthM.toFixed(2)} m</span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--muted)">{m.refuge}</span>
            <span className="font-mono font-medium">
              {metrics.hasRefugeIsland ? m.present : m.none}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--muted)">
              {m.speeds(ADULT_WALK_SPEED_MPS.toFixed(1), SENIOR_WALK_SPEED_MPS.toFixed(1))}
            </span>
            <span className="font-mono font-medium">
              {metrics.crossingTimeAdultS}s / {metrics.crossingTimeSeniorS}s
            </span>
          </div>
        </div>

        {clean && (
          <div className="rounded-sm border border-(--accent) bg-(--accent-lt) p-4 text-xs">
            <p className="font-medium text-(--accent)">{m.cleanTitle}</p>
            <p className="mt-1 text-(--text)">
              {m.cleanDetail}
            </p>
          </div>
        )}
        {metrics.diagnostics.length > 0 && (
          <ul className="space-y-2.5 text-xs">
            {metrics.diagnostics.map((d) => {
              const { title, detail } = diagnosticText(t, d);
              return (
              <li
                key={d.id}
                className={`rounded-sm border p-3.5 ${
                  d.severity === "error" || d.severity === "warn"
                    ? "border-(--warn) bg-(--warn-lt)"
                    : d.severity === "pass"
                      ? "border-(--accent) bg-(--accent-lt)"
                      : "border-(--border) bg-(--bg)"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`shrink-0 font-mono text-[10px] uppercase tracking-wider ${
                      d.severity === "pass" ? "text-(--accent)" : "text-(--warn)"
                    }`}
                  >
                    {t.severity[d.severity]}
                  </span>
                  <span className="font-medium text-(--text)">{title}</span>
                </div>
                <p className="mt-1 leading-relaxed text-(--muted)">{detail}</p>
                <button
                  type="button"
                  onClick={() => onOpenModel(d.id)}
                  aria-label={m.ruleSourceLabel(title)}
                  className="mt-1 min-h-6 underline underline-offset-4 hover:text-(--accent)"
                >
                  {m.ruleSource}
                </button>
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
