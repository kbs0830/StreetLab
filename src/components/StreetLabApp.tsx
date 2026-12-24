"use client";

import dynamic from "next/dynamic";
import { parseAsString, useQueryStates } from "nuqs";
import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from "react";
import { CUSTOM_BASELINE_ID, resolveBaseline } from "@/domain/baseline";
import { STREET_CASES, type StreetCase } from "@/domain/cases";
import { evaluateChallenge, findChallenge, type Challenge } from "@/domain/challenges";
import {
  addSegment,
  mirrorLeftHalf,
  moveSegment,
  removeSegment,
  resizeSegment,
  setSegmentDirection,
  withStableIds,
} from "@/domain/compare";
import {
  downloadPngCompareCard,
  downloadPngShareCard,
  downloadSvgFile,
  type CardTheme,
} from "@/domain/export-card";
import { resolveDesign } from "@/domain/deep-link";
import { evaluateStreet } from "@/domain/metrics";
import { DEFAULT_MODEL_PARAMS, hasCustomParams, type ModelParams } from "@/domain/model-params";
import { DEFAULT_PRESET, STREET_PRESETS } from "@/domain/presets";
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";
import type { RuleId } from "@/domain/rules";
import type { LaneDirection, SegmentKind, StreetDesign } from "@/domain/types";
import { encodeStreetParams } from "@/domain/url-codec";
import { AFTER_SVG_ID, BEFORE_SVG_ID, BeforeAfterPanel } from "./BeforeAfterPanel";
import { CaseLibrary } from "./CaseLibrary";
import { ChallengePanel } from "./ChallengePanel";
import { ClimateCard } from "./ClimateCard";
import { DraftInput } from "./DraftInput";
import { DraftsPanel } from "./DraftsPanel";
import { LanguageSwitch } from "./LanguageSwitch";
import { ViewTabs, viewPanelId, viewTabId } from "./junction/ViewTabs";
import { MetricsDashboard } from "./MetricsDashboard";
import { ModelReferenceModal } from "./ModelReferenceModal";
import { PrintReport } from "./PrintReport";
import { SegmentEditor } from "./SegmentEditor";
import { StandardsCard } from "./StandardsCard";
import { StreetCrossSectionSvg } from "./StreetCrossSectionSvg";
import { readTheme, saveTheme, subscribeTheme, type ThemeChoice } from "./theme";

const MAIN_SVG_ID = "streetlab-main-svg";
const JUNCTION_SVG_ID = "streetlab-junction-svg";

// 掃掠計算要上百毫秒，超過 Cloudflare Workers 單次請求的 CPU 上限，所以只在瀏覽器算
const JunctionView = dynamic(
  () => import("./junction/JunctionView").then((mod) => mod.JunctionView),
  { ssr: false, loading: () => <JunctionLoading /> },
);

function JunctionLoading() {
  return <p className="text-xs text-(--muted)">{useT().views.junctionLoading}</p>;
}

const queryParsers = {
  w: parseAsString,
  s: parseAsString,
  name: parseAsString,
  preset: parseAsString,
  cmp: parseAsString,
  bw: parseAsString,
  bs: parseAsString,
  bn: parseAsString,
  ch: parseAsString,
  view: parseAsString,
};

const HISTORY_LIMIT = 50;

interface Snapshot {
  design: StreetDesign;
  selectedId: string | null;
}

/** 在這些欄位裡 Ctrl+Z 是瀏覽器自己的文字復原，不攔截 */
function isTextEntry(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement) return target.type !== "range";
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeSystemDark(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function StreetLabApp() {
  const t = useT();
  const a = t.app;
  const [params, setParams] = useQueryStates(queryParsers, {
    history: "replace",
    shallow: true,
  });

  const fromUrl = useMemo(
    () => resolveDesign({ w: params.w, s: params.s, preset: params.preset, name: params.name }),
    [params.w, params.s, params.preset, params.name],
  );

  const [segmentIds, setSegmentIds] = useState<string[]>([]);
  const design: StreetDesign = useMemo(() => {
    const base = fromUrl.design;
    return { ...base, segments: withStableIds(base.segments, segmentIds) };
  }, [fromUrl, segmentIds]);

  const [selectedId, setSelectedId] = useState<string | null>(
    () => design.segments[0]?.id ?? null,
  );
  const [history, setHistory] = useState<{ past: Snapshot[]; future: Snapshot[] }>({
    past: [],
    future: [],
  });
  const [modelParams, setModelParams] = useState<ModelParams>(DEFAULT_MODEL_PARAMS);
  const [modelOpen, setModelOpen] = useState(false);
  const [focusedRule, setFocusedRule] = useState<RuleId | null>(null);
  const [cardTheme, setCardTheme] = useState<CardTheme>("light");
  const [statusMsg, setStatusMsg] = useState("");
  const [showShade, setShowShade] = useState(false);
  const challenge = findChallenge(params.ch);
  const theme = useSyncExternalStore<ThemeChoice>(subscribeTheme, readTheme, () => "auto");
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
  const view = params.view === "junction" ? "junction" : "section";

  const metrics = useMemo(
    () => evaluateStreet(design, modelParams),
    [design, modelParams],
  );

  const baselineMetrics = useMemo(
    () => evaluateStreet(baseline.design, modelParams),
    [baseline.design, modelParams],
  );

  function commitDesign(next: StreetDesign) {
    setHistory(({ past }) => ({
      past: [...past, { design, selectedId }].slice(-HISTORY_LIMIT),
      future: [],
    }));
    writeDesign(next);
  }

  function travel(direction: "undo" | "redo") {
    const { past, future } = history;
    const target = direction === "undo" ? past.at(-1) : future.at(-1);
    if (!target) return;
    const current: Snapshot = { design, selectedId };
    setHistory(
      direction === "undo"
        ? { past: past.slice(0, -1), future: [...future, current] }
        : { past: [...past, current], future: future.slice(0, -1) },
    );
    // 焦點所在的卡片若會消失，先移到復原鈕，免得鍵盤使用者被丟回頁首
    const card = document.activeElement?.closest<HTMLElement>("[data-segment-id]");
    if (card && !target.design.segments.some((seg) => seg.id === card.dataset.segmentId)) {
      document.getElementById(`history-${direction}`)?.focus();
    }
    writeDesign(target.design);
    setSelectedId(target.selectedId);
    setStatusMsg(direction === "undo" ? a.undone : a.redone);
  }

  const onHistoryKey = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (isTextEntry(event.target) || modelOpen) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && !(key === "y" && event.ctrlKey)) return;
    event.preventDefault();
    travel(key === "y" || event.shiftKey ? "redo" : "undo");
  });
  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent) => onHistoryKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  function writeDesign(next: StreetDesign) {
    const encoded = encodeStreetParams(next);
    setSegmentIds(next.segments.map((seg) => seg.id));
    void setParams({ w: encoded.w, s: encoded.s, name: next.name, preset: null });
  }

  /** 整份換掉斷面（模板、案例、挑戰），一步就能復原 */
  function loadDesign(next: StreetDesign, message: string) {
    commitDesign(next);
    setSelectedId(next.segments[0]?.id ?? null);
    setStatusMsg(message);
  }

  function applyPreset(presetId: string) {
    const preset = STREET_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    loadDesign(preset.design, a.presetLoaded(t.presets[preset.id].label));
    setLastPresetId(preset.id);
  }

  function handleLoadCase(streetCase: StreetCase, side: "before" | "after") {
    loadDesign(streetCase[side], a.caseLoaded(t.caseText[streetCase.id].title, side));
  }

  function handleCompareCase(streetCase: StreetCase) {
    loadDesign(streetCase.after, a.caseCompared(t.caseText[streetCase.id].title));
    const encoded = encodeStreetParams(streetCase.before);
    void setParams({
      cmp: CUSTOM_BASELINE_ID,
      bw: encoded.w,
      bs: encoded.s,
      bn: streetCase.before.name,
    });
  }

  function handleStartChallenge(next: Challenge) {
    loadDesign(next.start, a.challengeStarted(t.challenges.list[next.id].title));
    void setParams({ ch: next.id });
  }

  function handleReset() {
    // 重新整理後只剩網址，先用名稱認模板，認不出來才用最後載入的
    const fromCase = STREET_CASES.flatMap((c) => [c.before, c.after]).find(
      (d) => d.name === design.name,
    );
    if (fromCase) {
      loadDesign(fromCase, a.caseReset(displayName(t, fromCase.name)));
      return;
    }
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

  function handleDirection(id: string, direction: LaneDirection | null) {
    commitDesign({ ...design, segments: setSegmentDirection(design.segments, id, direction) });
  }

  function openModel(ruleId: RuleId | null = null) {
    setFocusedRule(ruleId);
    setModelOpen(true);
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
    setStatusMsg(a.mirrored);
  }

  function toggleCompare() {
    void setParams(
      compareEnabled
        ? { cmp: null, bw: null, bs: null, bn: null }
        : { cmp: STREET_PRESETS[0]!.id },
    );
  }

  function setCustomBaseline(next: StreetDesign) {
    const encoded = encodeStreetParams(next);
    void setParams({ cmp: CUSTOM_BASELINE_ID, bw: encoded.w, bs: encoded.s, bn: next.name });
  }

  function handleUseCurrentAsBaseline() {
    setCustomBaseline(design);
    setStatusMsg(a.baselineSet);
  }

  /** 草稿匣與匯入檔的設計；走 commitDesign，才能用復原退回 */
  function handleLoadDesign(next: StreetDesign) {
    commitDesign(next);
    setSelectedId(next.segments[0]?.id ?? null);
  }

  /** 點剖面圖：選取該段，並把焦點（連同捲動）帶到它的加寬按鈕 */
  function handleSelectFromDiagram(id: string) {
    setSelectedId(id);
    document.querySelector<HTMLButtonElement>(`[data-grow-id="${id}"]`)?.focus();
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusMsg(a.linkCopied);
    } catch {
      setStatusMsg(a.clipboardBlocked);
    }
  }

  function handleDownloadSvg() {
    if (view === "junction") {
      const plan = document.getElementById(JUNCTION_SVG_ID);
      if (!(plan instanceof SVGSVGElement)) return;
      downloadSvgFile(plan, `streetlab-${design.rowWidthM}m-junction.svg`, cardTheme);
      setStatusMsg(a.junctionSvgDone);
      return;
    }
    const el = document.getElementById(MAIN_SVG_ID);
    if (!(el instanceof SVGSVGElement)) return;
    downloadSvgFile(el, `streetlab-${design.rowWidthM}m.svg`, cardTheme);
    setStatusMsg(a.svgDone);
  }

  /** 圖卡上的名稱跟著語言 */
  function shown(value: StreetDesign): StreetDesign {
    return { ...value, name: displayName(t, value.name) };
  }

  function challengeNote(): string | undefined {
    if (!challenge) return undefined;
    const { passed, results, complete } = evaluateChallenge(challenge, design);
    return a.challengeNote(t.challenges.list[challenge.id].title, complete, passed, results.length);
  }

  async function handleDownloadPng() {
    const el = document.getElementById(MAIN_SVG_ID);
    if (!(el instanceof SVGSVGElement)) return;
    const options = {
      filename: `streetlab-${design.rowWidthM}m.png`,
      theme: cardTheme,
      customParams: hasCustomParams(modelParams),
      note: challengeNote(),
      dict: t,
    };
    try {
      const beforeEl = document.getElementById(BEFORE_SVG_ID);
      const afterEl = document.getElementById(AFTER_SVG_ID);
      if (
        compareEnabled &&
        beforeEl instanceof SVGSVGElement &&
        afterEl instanceof SVGSVGElement
      ) {
        await downloadPngCompareCard(
          { svgEl: beforeEl, design: shown(baseline.design), metrics: baselineMetrics },
          { svgEl: afterEl, design: shown(design), metrics },
          options,
        );
      } else {
        await downloadPngShareCard({ svgEl: el, design: shown(design), metrics }, options);
      }
      setStatusMsg(a.pngDone);
    } catch {
      setStatusMsg(a.pngFailed);
    }
  }

  function toggleTheme() {
    const nextDark = !isDark;
    saveTheme(nextDark === systemDark ? "auto" : nextDark ? "dark" : "light");
  }

  return (
    <>
    <PrintReport
      before={{ id: baseline.id, design: baseline.design, metrics: baselineMetrics }}
      after={{ design, metrics }}
      modelParams={modelParams}
    />
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-8 print:hidden">
      {/* Top header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-(--border) pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs tracking-wider text-(--muted)">
            {a.kicker}
          </p>
          <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">
            {a.heading}
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-(--muted) sm:text-sm">
            {a.intro}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitch />
          <button
            type="button"
            hidden={view === "junction"}
            onClick={toggleCompare}
            aria-pressed={compareEnabled}
            className={`min-h-10 rounded-sm border px-3 text-xs font-medium transition-colors ${
              compareEnabled
                ? "border-(--accent) bg-(--accent) text-(--bg)"
                : "border-(--field-border) bg-(--surface) text-(--text) hover:border-(--accent)"
            }`}
          >
            {compareEnabled ? a.compareOff : a.compareOn}
          </button>
          {(["undo", "redo"] as const).map((direction) => {
            const steps = direction === "undo" ? history.past : history.future;
            return (
              <button
                key={direction}
                id={`history-${direction}`}
                type="button"
                onClick={() => travel(direction)}
                aria-disabled={steps.length === 0}
                aria-keyshortcuts={
                  direction === "undo" ? "Control+Z Meta+Z" : "Control+Shift+Z Meta+Shift+Z"
                }
                title={direction === "undo" ? "Ctrl/⌘ + Z" : "Ctrl/⌘ + Shift + Z"}
                className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent) aria-disabled:opacity-35"
              >
                {direction === "undo" ? a.undo : a.redo}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            {a.copyLink}
          </button>
          <label className="inline-flex items-center gap-1.5 text-xs text-(--muted)">
            <span>{a.exportTheme}</span>
            <select
              value={cardTheme}
              onChange={(e) => setCardTheme(e.target.value === "dark" ? "dark" : "light")}
              className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-2 text-xs text-(--text)"
            >
              <option value="light">{a.light}</option>
              <option value="dark">{a.dark}</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            {a.exportSvg}
          </button>
          <button
            type="button"
            hidden={view === "junction"}
            onClick={() => void handleDownloadPng()}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            {a.exportPng}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)"
          >
            {a.print}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={a.toggleTheme}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 font-mono text-xs hover:border-(--accent)"
          >
            {isDark ? a.light : a.dark}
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
      {fromUrl.unknownPreset && (
        <p className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3.5 py-2 text-xs text-(--text)">
          {t.notices.unknownPreset}
        </p>
      )}
      {fromUrl.invalidQuery && (
        <p className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3.5 py-2 text-xs text-(--text)">
          {t.notices.invalidQuery}
        </p>
      )}
      {baseline.invalid && (
        <p className="rounded-sm border border-(--warn) bg-(--warn-lt) px-3.5 py-2 text-xs text-(--text)">
          {t.notices.invalidBaseline}
        </p>
      )}

      {/* Preset selector bar */}
      <section aria-label={a.presetsRegion} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-medium text-(--muted)">
            {a.presetsHeading}
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-(--muted)">
            <span>{a.designName}</span>
            <DraftInput
              type="text"
              value={displayName(t, design.name)}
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
            {a.reset}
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
                <span>{t.presets[preset.id].label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3">
        <CaseLibrary onLoad={handleLoadCase} onCompare={handleCompareCase} />
        <ChallengePanel
          design={design}
          active={challenge}
          onStart={handleStartChallenge}
          onExit={() => void setParams({ ch: null })}
          onCopyLink={() => void handleCopyLink()}
        />
      </div>

      <ViewTabs
        view={view}
        onChange={(next) => void setParams({ view: next === "junction" ? next : null })}
      />
      <div
        role="tabpanel"
        id={viewPanelId("junction")}
        aria-labelledby={viewTabId("junction")}
        hidden={view !== "junction"}
      >
        {view === "junction" && <JunctionView design={design} svgId={JUNCTION_SVG_ID} />}
      </div>
      <div
        role="tabpanel"
        id={viewPanelId("section")}
        aria-labelledby={viewTabId("section")}
        hidden={view !== "section"}
        className="space-y-8"
      >
        {view === "section" && (
          <>
              {/* Main SVG Cross-Section */}
              <section
                aria-label={a.diagramRegion}
                className="rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium">{displayName(t, design.name)}</span>
                  <span className="font-mono text-(--muted)">
                    {a.diagramHint}
                  </span>
                  <label className="flex min-h-8 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showShade}
                      onChange={(e) => setShowShade(e.target.checked)}
                      className="size-6 accent-(--accent)"
                    />
                    {a.showShade}
                  </label>
                </div>
                <div className="rounded-sm border border-(--border) bg-(--bg) p-2">
                  {/* 手機顯示窄版；寬版仍留在頁面上，匯出一律用它 */}
                  <StreetCrossSectionSvg
                    svgId={MAIN_SVG_ID}
                    design={design}
                    showShade={showShade}
                    selectedId={selectedId}
                    onSelect={handleSelectFromDiagram}
                    className="max-md:hidden"
                  />
                  <StreetCrossSectionSvg
                    design={design}
                    showShade={showShade}
                    layout="narrow"
                    selectedId={selectedId}
                    onSelect={handleSelectFromDiagram}
                    className="md:hidden"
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
                  showShade={showShade}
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
                onDirectionChange={handleDirection}
                onMove={handleMove}
                onRemove={handleRemove}
                onMirror={handleMirror}
              />

              <ClimateCard design={design} />

              <StandardsCard design={design} />

              {/* Metrics & diagnostics */}
              <MetricsDashboard
                design={design}
                metrics={metrics}
                params={modelParams}
                onParamsChange={setModelParams}
                onOpenModel={openModel}
              />
          </>
        )}
      </div>

      <DraftsPanel
        design={design}
        onLoad={handleLoadDesign}
        onUseAsBaseline={setCustomBaseline}
      />

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-(--border) pt-6 text-xs text-(--muted)">
        <p>
          {a.footer}{" "}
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
          onClick={() => openModel()}
          className="underline underline-offset-4 hover:text-(--accent)"
        >
          {a.openModel}
        </button>
      </footer>

      <ModelReferenceModal
        open={modelOpen}
        focusedRule={focusedRule}
        onClose={() => setModelOpen(false)}
      />
    </div>
    </>
  );
}
