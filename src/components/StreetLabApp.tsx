"use client";

import { parseAsString, useQueryStates } from "nuqs";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CUSTOM_BASELINE_ID, resolveBaseline } from "@/domain/baseline";
import {
  addSegment,
  mirrorLeftHalf,
  moveSegment,
  removeSegment,
  resizeSegment,
  withStableIds,
} from "@/domain/compare";
import {
  downloadPngCompareCard,
  downloadPngShareCard,
  downloadSvgFile,
} from "@/domain/export-card";
import { evaluateStreet } from "@/domain/metrics";
import { DEFAULT_PRESET, STREET_PRESETS } from "@/domain/presets";
import type { SegmentKind, StreetDesign } from "@/domain/types";
import { decodeStreetParams, encodeStreetParams } from "@/domain/url-codec";
import { AFTER_SVG_ID, BEFORE_SVG_ID, BeforeAfterPanel } from "./BeforeAfterPanel";
import { DraftInput } from "./DraftInput";
import { MetricsDashboard } from "./MetricsDashboard";
import { ModelReferenceModal } from "./ModelReferenceModal";
import { SegmentEditor } from "./SegmentEditor";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";

const MAIN_SVG_ID = "streetlab-main-svg";

const queryParsers = {
  w: parseAsString,
  s: parseAsString,
  name: parseAsString,
  cmp: parseAsString,
  bw: parseAsString,
  bs: parseAsString,
  bn: parseAsString,
};

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeSystemDark(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function StreetLabApp() {
  const [params, setParams] = useQueryStates(queryParsers, {
    history: "replace",
    shallow: true,
  });

  const decodedFromUrl = useMemo(
    () => decodeStreetParams(params.w, params.s, params.name ?? "自訂斷面"),
    [params.w, params.s, params.name],
  );

  const [segmentIds, setSegmentIds] = useState<string[]>([]);
  const design: StreetDesign = useMemo(() => {
    const base = decodedFromUrl ?? DEFAULT_PRESET.design;
    return { ...base, segments: withStableIds(base.segments, segmentIds) };
  }, [decodedFromUrl, segmentIds]);
  const hasInvalidQuery = Boolean((params.w || params.s) && !decodedFromUrl);

  const [selectedId, setSelectedId] = useState<string | null>(
    () => design.segments[0]?.id ?? null,
  );
  const [peakPedFlowPph, setPeakPedFlowPph] = useState(600);
  const [modelOpen, setModelOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [theme, setTheme] = useState<"auto" | "light" | "dark">("auto");
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );
  const isDark = theme === "auto" ? systemDark : theme === "dark";
  const [lastPresetId, setLastPresetId] = useState(DEFAULT_PRESET.id);

  const baseline = useMemo(
    () => resolveBaseline({ cmp: params.cmp, bw: params.bw, bs: params.bs, bn: params.bn }),
    [params.cmp, params.bw, params.bs, params.bn],
  );
  const compareEnabled = baseline.enabled;

  const metrics = useMemo(
    () => evaluateStreet(design, { peakPedFlowPph }),
    [design, peakPedFlowPph],
  );

  const baselineMetrics = useMemo(
    () => evaluateStreet(baseline.design, { peakPedFlowPph }),
    [baseline.design, peakPedFlowPph],
  );

  function commitDesign(next: StreetDesign) {
    const encoded = encodeStreetParams(next);
    setSegmentIds(next.segments.map((seg) => seg.id));
    void setParams({ w: encoded.w, s: encoded.s, name: next.name });
  }

  function applyPreset(presetId: string) {
    const preset = STREET_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    commitDesign(preset.design);
    setLastPresetId(preset.id);
    setSelectedId(preset.design.segments[0]?.id ?? null);
    setStatusMsg(`已載入模板：${preset.label}`);
  }

  function handleReset() {
    // 重新整理後只剩網址，先用名稱認模板，認不出來才用最後載入的
    const current = STREET_PRESETS.find((p) => p.design.name === design.name);
    applyPreset(current?.id ?? lastPresetId);
  }

  function handleAdd(kind: SegmentKind) {
    const selectedIndex = design.segments.findIndex((s) => s.id === selectedId);
    const { segments, addedId } = addSegment(
      design.segments,
      kind,
      selectedIndex >= 0 ? selectedIndex : undefined,
    );
    commitDesign({ ...design, segments });
    setSelectedId(addedId);
  }

  function handleResize(id: string, deltaM: number) {
    commitDesign({ ...design, segments: resizeSegment(design.segments, id, deltaM) });
  }

  function handleMove(fromIndex: number, toIndex: number) {
    commitDesign({ ...design, segments: moveSegment(design.segments, fromIndex, toIndex) });
  }

  function handleRemove(id: string) {
    const index = design.segments.findIndex((s) => s.id === id);
    const next = removeSegment(design.segments, id);
    commitDesign({ ...design, segments: next });
    if (selectedId === id) setSelectedId((next[index] ?? next[index - 1])?.id ?? null);
  }

  function handleMirror() {
    const next = mirrorLeftHalf(design.segments);
    commitDesign({ ...design, segments: next });
    setSelectedId(next[0]?.id ?? null);
    setStatusMsg("已依左半段左右對稱鏡像");
  }

  function toggleCompare() {
    void setParams(
      compareEnabled
        ? { cmp: null, bw: null, bs: null, bn: null }
        : { cmp: STREET_PRESETS[0]!.id },
    );
  }

  function handleUseCurrentAsBaseline() {
    const encoded = encodeStreetParams(design);
    void setParams({
      cmp: CUSTOM_BASELINE_ID,
      bw: encoded.w,
      bs: encoded.s,
      bn: design.name,
    });
    setStatusMsg("已把目前設計設為對照基準");
  }

  /** 點剖面圖：選取該段，並把焦點（連同捲動）帶到它的加寬按鈕 */
  function handleSelectFromDiagram(id: string) {
    setSelectedId(id);
    document.querySelector<HTMLButtonElement>(`[data-grow-id="${id}"]`)?.focus();
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusMsg("已複製分享連結");
    } catch {
      setStatusMsg("無法存取剪貼簿，請直接複製瀏覽器網址列");
    }
  }

  function handleDownloadSvg() {
    const el = document.getElementById(MAIN_SVG_ID);
    if (!(el instanceof SVGSVGElement)) return;
    downloadSvgFile(el, `streetlab-${design.rowWidthM}m.svg`);
    setStatusMsg("已下載向量 SVG 斷面圖");
  }

  async function handleDownloadPng() {
    const el = document.getElementById(MAIN_SVG_ID);
    if (!(el instanceof SVGSVGElement)) return;
    const filename = `streetlab-${design.rowWidthM}m.png`;
    try {
      const beforeEl = document.getElementById(BEFORE_SVG_ID);
      const afterEl = document.getElementById(AFTER_SVG_ID);
      if (
        compareEnabled &&
        beforeEl instanceof SVGSVGElement &&
        afterEl instanceof SVGSVGElement
      ) {
        await downloadPngCompareCard(
          { svgEl: beforeEl, design: baseline.design, metrics: baselineMetrics },
          { svgEl: afterEl, design, metrics },
          filename,
        );
      } else {
        await downloadPngShareCard(el, design, metrics, filename);
      }
      setStatusMsg("已匯出 2× 高解析 PNG 分享圖卡");
    } catch {
      setStatusMsg("PNG 圖卡匯出失敗，請稍後再試");
    }
  }

  function toggleTheme() {
    const next = isDark ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
      {/* Top header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-(--border) pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs tracking-wider text-(--muted)">
            STREETLAB · 台灣人本街道斷面實驗室
          </p>
          <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">
            街道路權分配與運人效率試算
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-(--muted) sm:text-sm">
            免登入、網址即設計稿。調整台灣都市常見路權配置，即時對照運人容量（雙向合計，人／小時）、行人服務水準與過街安全。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleCompare}
            aria-pressed={compareEnabled}
            className={`min-h-10 rounded-sm border px-3 text-xs font-medium transition-colors ${
              compareEnabled
                ? "border-(--accent) bg-(--accent) text-(--bg)"
                : "border-(--field-border) bg-(--surface) text-(--text) hover:border-(--accent)"
            }`}
          >
            {compareEnabled ? "關閉前後對照" : "開啟前後對照"}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            複製分享連結
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            匯出 SVG
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            匯出 PNG 圖卡
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="切換淺色或深色模式"
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 font-mono text-xs hover:border-(--accent)"
          >
            {isDark ? "淺色" : "深色"}
          </button>
        </div>
      </header>

      {/* Screen-reader & subtle status bar */}
      <div className="sr-only" role="status" aria-live="polite">
        {statusMsg}
      </div>
      {statusMsg && (
        <p className="rounded-sm border border-(--border) bg-(--surface) px-3.5 py-2 text-xs text-(--muted)">
          {statusMsg}
        </p>
      )}
      {hasInvalidQuery && (
        <p className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3.5 py-2 text-xs text-(--text)">
          網址中的斷面參數格式無效，已自動退回預設模板。
        </p>
      )}
      {baseline.invalid && (
        <p className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3.5 py-2 text-xs text-(--text)">
          網址中的對照基準參數格式無效，已自動退回預設模板。
        </p>
      )}

      {/* Preset selector bar */}
      <section aria-label="預設台灣與跨國街道模板" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-medium text-(--muted)">
            快速載入模板 · Taiwan / Japan / Netherlands Presets
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-(--muted)">
            <span>設計名稱</span>
            <DraftInput
              type="text"
              value={design.name}
              maxLength={80}
              onCommit={(name) => {
                if (name.trim()) commitDesign({ ...design, name });
              }}
              className="min-h-9 w-48 rounded-sm border border-(--field-border) bg-(--bg) px-2.5 text-xs text-(--text)"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            重設為目前模板
          </button>
          {STREET_PRESETS.map((preset) => {
            const active =
              design.name === preset.design.name &&
              design.rowWidthM === preset.design.rowWidthM &&
              design.segments.length === preset.design.segments.length;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`min-h-10 rounded-sm border px-3 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? "border-(--accent) bg-(--accent-lt) text-(--text)"
                    : "border-(--border) bg-(--surface) text-(--text) hover:border-(--field-border)"
                }`}
              >
                <span className="mr-1.5 font-mono text-[10px] text-(--accent)">
                  {preset.region}
                </span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main SVG Cross-Section */}
      <section
        aria-label="街道斷面工程圖"
        className="rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-6 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium">{design.name}</span>
          <span className="font-mono text-(--muted)">
            點選任一斷面可直接選取並於下方微調寬度
          </span>
        </div>
        <div
          role="region"
          aria-label="斷面圖（可左右捲動）"
          tabIndex={0}
          className="overflow-x-auto rounded-sm border border-(--border) bg-(--bg) p-2"
        >
          <StreetCrossSectionSvg
            svgId={MAIN_SVG_ID}
            design={design}
            selectedId={selectedId}
            onSelect={handleSelectFromDiagram}
          />
        </div>
      </section>

      {/* Optional Before / After comparison */}
      {compareEnabled && (
        <BeforeAfterPanel
          baselineId={baseline.id}
          customBaseline={baseline.custom}
          onUseCurrentAsBaseline={handleUseCurrentAsBaseline}
          onBaselineChange={(id) => void setParams({ cmp: id })}
          baselineDesign={baseline.design}
          baselineMetrics={baselineMetrics}
          currentDesign={design}
          currentMetrics={metrics}
        />
      )}

      {/* Segment editor */}
      <SegmentEditor
        design={design}
        metrics={metrics}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onRowWidthChange={(w) => commitDesign({ ...design, rowWidthM: w })}
        onAdd={handleAdd}
        onResize={handleResize}
        onMove={handleMove}
        onRemove={handleRemove}
        onMirror={handleMirror}
      />

      {/* Metrics & diagnostics */}
      <MetricsDashboard
        design={design}
        metrics={metrics}
        peakPedFlowPph={peakPedFlowPph}
        onPeakPedFlowChange={setPeakPedFlowPph}
        onOpenModelModal={() => setModelOpen(true)}
      />

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-(--border) pt-6 text-xs text-(--muted)">
        <p>
          StreetLab · PINGWEI LI · 運輸學試算與模型假設公開於{" "}
          <a
            href="https://github.com/kbs0830/StreetLab"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-(--accent)"
          >
            GitHub
          </a>
        </p>
        <button
          type="button"
          onClick={() => setModelOpen(true)}
          className="underline underline-offset-4 hover:text-(--accent)"
        >
          法規出處與模型假設
        </button>
      </footer>

      <ModelReferenceModal open={modelOpen} onClose={() => setModelOpen(false)} />
    </div>
  );
}
