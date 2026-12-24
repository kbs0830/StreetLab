"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { CUSTOM_BASELINE_ID } from "@/domain/baseline";
import { buildDeltaTiles } from "@/domain/compare";
import { STREET_PRESETS } from "@/domain/presets";
import type { StreetDesign, StreetMetrics } from "@/domain/types";
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

export const BEFORE_SVG_ID = "streetlab-before-svg";
export const AFTER_SVG_ID = "streetlab-after-svg";

interface BeforeAfterPanelProps {
  baselineId: string;
  onBaselineChange: (id: string) => void;
  customBaseline: StreetDesign | null;
  onUseCurrentAsBaseline: () => void;
  baselineDesign: StreetDesign;
  baselineMetrics: StreetMetrics;
  currentDesign: StreetDesign;
  currentMetrics: StreetMetrics;
  showShade: boolean;
}

type Side = "before" | "after";
const SIDES: readonly Side[] = ["before", "after"];

/** 與 Tailwind 的 lg 斷點一致：以上並排，以下改分頁 */
const WIDE_QUERY = "(min-width: 64rem)";

function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function BeforeAfterPanel({
  baselineId,
  onBaselineChange,
  customBaseline,
  onUseCurrentAsBaseline,
  baselineDesign,
  baselineMetrics,
  currentDesign,
  currentMetrics,
  showShade,
}: BeforeAfterPanelProps) {
  const t = useT();
  const c = t.compare;
  const tiles = buildDeltaTiles(baselineMetrics, currentMetrics, t);
  const isWide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
  const [activeSide, setActiveSide] = useState<Side>("after");
  const tabRefs = useRef<Partial<Record<Side, HTMLButtonElement | null>>>({});

  function handleTabKey(event: KeyboardEvent) {
    const index = SIDES.indexOf(activeSide);
    const nextIndex = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: SIDES.length - 1,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const next = SIDES[(nextIndex + SIDES.length) % SIDES.length]!;
    setActiveSide(next);
    tabRefs.current[next]?.focus();
  }

  const panels = {
    before: {
      tab: c.beforeTab,
      badge: c.beforeBadge,
      design: baselineDesign,
      svgId: BEFORE_SVG_ID,
      regionLabel: c.beforeRegion,
    },
    after: {
      tab: c.afterTab,
      badge: c.afterBadge,
      design: currentDesign,
      svgId: AFTER_SVG_ID,
      regionLabel: c.afterRegion,
    },
  };

  return (
    <section
      aria-label={c.region}
      className="rounded-sm border border-(--accent) bg-(--surface) p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">{c.heading}</h2>
          <p className="text-xs text-(--muted)">
            {c.intro}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <label className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs">
            <span className="text-(--muted)">{c.baseline}</span>
            <select
              value={baselineId}
              onChange={(e) => onBaselineChange(e.target.value)}
              className="min-h-10 min-w-0 max-w-full rounded-sm border border-(--field-border) bg-(--bg) px-2.5 text-xs text-(--text)"
            >
              {customBaseline && (
                <option value={CUSTOM_BASELINE_ID}>
                  {c.custom(displayName(t, customBaseline.name))}
                </option>
              )}
              {STREET_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.region}] {t.presets[p.id].label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={onUseCurrentAsBaseline}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            {c.useCurrent}
          </button>
        </div>
      </div>

      {/* 4 Delta KPI Tiles */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.id} className="rounded-sm border border-(--border) bg-(--bg) p-3.5">
            <dt className="text-[11px] text-(--muted)">{tile.label}</dt>
            <dd
              className={`mt-1 font-mono text-lg font-medium ${
                tile.improved ? "text-(--accent)" : "text-(--warn)"
              }`}
            >
              {tile.value}
            </dd>
            <dd className="text-[11px] font-mono text-(--muted)">{tile.detail}</dd>
          </div>
        ))}
      </dl>

      {!isWide && (
        <div role="tablist" aria-label={c.tabsLabel} className="flex gap-2">
          {SIDES.map((side) => (
            <button
              key={side}
              ref={(el) => {
                tabRefs.current[side] = el;
              }}
              type="button"
              role="tab"
              id={`compare-tab-${side}`}
              aria-selected={activeSide === side}
              aria-controls={`compare-panel-${side}`}
              tabIndex={activeSide === side ? 0 : -1}
              onClick={() => setActiveSide(side)}
              onKeyDown={handleTabKey}
              className={`min-h-11 flex-1 rounded-sm border px-3 text-xs font-medium ${
                activeSide === side
                  ? "border-(--accent) bg-(--accent) text-(--bg)"
                  : "border-(--field-border) bg-(--bg) text-(--text)"
              }`}
            >
              {panels[side].tab}
            </button>
          ))}
        </div>
      )}

      {/* lg 以上並排；以下一次顯示一張 */}
      <div className="grid gap-4 lg:grid-cols-2">
        {SIDES.map((side) => {
          const panel = panels[side];
          const isAfter = side === "after";
          return (
            <div
              key={side}
              id={`compare-panel-${side}`}
              role={isWide ? undefined : "tabpanel"}
              aria-labelledby={isWide ? undefined : `compare-tab-${side}`}
              hidden={!isWide && activeSide !== side}
              className={`rounded-sm border bg-(--bg) p-3 min-w-0 space-y-2 ${
                isAfter ? "border-(--accent)" : "border-(--border)"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`shrink-0 font-mono text-[11px] ${
                    isAfter ? "text-(--accent)" : "text-(--muted)"
                  }`}
                >
                  {panel.badge}
                </span>
                <span className="min-w-0 font-medium wrap-anywhere">{displayName(t, panel.design.name)}</span>
              </div>
              <div role="region" aria-label={panel.regionLabel}>
                <StreetCrossSectionSvg
                  design={panel.design}
                  layout="narrow"
                  showShade={showShade}
                  className="mx-auto max-w-xl"
                />
                {/* 匯出圖卡用的寬版，不顯示 */}
                <StreetCrossSectionSvg
                  svgId={panel.svgId}
                  design={panel.design}
                  showShade={showShade}
                  className="hidden"
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
