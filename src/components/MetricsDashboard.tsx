"use client";

import { computeModeEfficiency } from "@/domain/compare";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { StreetDesign, StreetMetrics } from "@/domain/types";

interface MetricsDashboardProps {
  design: StreetDesign;
  metrics: StreetMetrics;
  peakPedFlowPph: number;
  onPeakPedFlowChange: (val: number) => void;
  onOpenModelModal: () => void;
}

export function MetricsDashboard({
  design,
  metrics,
  peakPedFlowPph,
  onPeakPedFlowChange,
  onOpenModelModal,
}: MetricsDashboardProps) {
  const modeRows = computeModeEfficiency(design.segments, metrics);

  return (
    <section aria-label="運輸學指標與人本安全診斷" className="grid gap-6 lg:grid-cols-12">
      {/* Left 7 cols: Headline KPIs + Space vs Capacity Efficiency */}
      <div className="space-y-6 lg:col-span-7">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">估算運人量（雙向合計）</dt>
            <dd className="mt-1 font-mono text-xl font-medium text-(--accent)">
              {metrics.capacityPphpd.total.toLocaleString("en-US")}
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">人／小時</dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">實體人行道</dt>
            <dd className="mt-1 font-mono text-xl font-medium">
              {metrics.physicalSidewalkWidthM.toFixed(2)}m
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              全人行空間 {metrics.pedestrianWidthM.toFixed(2)}m
            </dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">高齡過街秒數</dt>
            <dd className="mt-1 font-mono text-xl font-medium">
              {metrics.crossingTimeSeniorS}s
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              一般 {metrics.crossingTimeAdultS}s（{metrics.maxContinuousCrossingM}m）
            </dd>
          </div>
          <div className="rounded-sm border border-(--border) bg-(--surface) p-4">
            <dt className="text-xs text-(--muted)">行人服務水準</dt>
            <dd
              className={`mt-1 font-mono text-xl font-medium ${
                metrics.pedestrianLos === "F" || metrics.pedestrianLos === "E"
                  ? "text-(--warn)"
                  : "text-(--accent)"
              }`}
            >
              LOS {metrics.pedestrianLos}
            </dd>
            <dd className="mt-0.5 text-[11px] text-(--muted)">
              尖峰 {peakPedFlowPph} 人／時
            </dd>
          </div>
        </dl>

        {/* Space share vs People capacity share */}
        <div className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium">空間效率對比 · Space vs. People</h2>
              <p className="text-xs text-(--muted)">
                比較各運具「佔用多少路寬」與「貢獻多少每小時運人量（雙向合計）」
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenModelModal}
              className="min-h-9 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs text-(--text) hover:border-(--accent)"
            >
              檢視公式與法規出處
            </button>
          </div>

          <div className="space-y-4">
            {modeRows.map((row) => (
              <div key={row.group} className="space-y-1.5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{row.label}</span>
                  <span className="font-mono text-[11px] text-(--muted)">
                    路寬 {row.widthM}m（{row.widthSharePct}%）→{" "}
                    <strong className="text-(--text)">
                      {row.capacityPphpd.toLocaleString("en-US")} 人／時（{row.capacitySharePct}%）
                    </strong>
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-12 shrink-0 text-[10px] text-(--muted)">佔路寬</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--bg) border border-(--border)">
                      <div
                        style={{ width: `${row.widthSharePct}%` }}
                        className="h-full bg-(--muted) opacity-65"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-12 shrink-0 text-[10px] text-(--muted)">運人量</span>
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
                調整尖峰雙向行人需求（觀察 Pedestrian LOS 變化）
              </span>
              <span className="font-mono font-medium">
                {peakPedFlowPph.toLocaleString("en-US")} 人／小時 → LOS {metrics.pedestrianLos}
              </span>
            </label>
            <input
              type="range"
              min={200}
              max={2400}
              step={100}
              value={peakPedFlowPph}
              onChange={(e) => onPeakPedFlowChange(Number(e.target.value))}
              aria-label="尖峰雙向行人需求（人每小時）"
              className="mt-2 w-full accent-(--accent)"
            />
          </div>
        </div>
      </div>

      {/* Right 5 cols: Diagnostics & Crossing safety */}
      <div className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-4 lg:col-span-5">
        <div>
          <h2 className="text-sm font-medium">人本安全與法規診斷 · Diagnostics</h2>
          <p className="text-xs text-(--muted)">
            依據台灣市區道路設計原則與過街暴露時間自動檢核
          </p>
        </div>

        <div className="rounded-sm border border-(--border) bg-(--bg) p-3.5 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-(--muted)">單次最大連續穿越距離</span>
            <span className="font-mono font-medium">
              {metrics.maxContinuousCrossingM.toFixed(2)} m
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--muted)">中央庇護島（兩段式穿越）</span>
            <span className="font-mono font-medium">
              {metrics.hasRefugeIsland ? "已設置" : "無"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-(--muted)">一般（{ADULT_WALK_SPEED_MPS.toFixed(1)} m/s）／高齡（{SENIOR_WALK_SPEED_MPS.toFixed(1)} m/s）</span>
            <span className="font-mono font-medium">
              {metrics.crossingTimeAdultS}s / {metrics.crossingTimeSeniorS}s
            </span>
          </div>
        </div>

        {metrics.diagnostics.length === 0 ? (
          <div className="rounded-sm border border-(--accent) bg-(--accent-lt) p-4 text-xs">
            <p className="font-medium text-(--accent)">未偵測到常見人本安全地雷</p>
            <p className="mt-1 text-(--text)">
              此斷面在路權配置、實體人行道淨寬與連續過街暴露距離上符合 MVP 基本檢核原則。
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5 text-xs">
            {metrics.diagnostics.map((d) => (
              <li
                key={d.id}
                className={`rounded-sm border p-3.5 ${
                  d.severity === "error" || d.severity === "warn"
                    ? "border-(--warn) bg-(--warn-lt)"
                    : "border-(--border) bg-(--bg)"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-(--warn)">
                    {d.severity === "error"
                      ? "錯誤"
                      : d.severity === "warn"
                        ? "風險警告"
                        : "工程建議"}
                  </span>
                  <span className="font-medium text-(--text)">{d.title}</span>
                </div>
                <p className="mt-1 leading-relaxed text-(--muted)">{d.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
