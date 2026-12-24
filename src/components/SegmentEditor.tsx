"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import { DIRECTION_ARROWS, resolveDirections } from "@/domain/direction";
import type { LaneDirection, SegmentKind, StreetDesign, StreetMetrics } from "@/domain/types";
import { useT } from "@/i18n/context";
import { DraftInput } from "./DraftInput";

interface SegmentEditorProps {
  design: StreetDesign;
  metrics: StreetMetrics;
  selectedId: string | null;
  /** null 代表取消選取（手機上收合卡片） */
  onSelect: (id: string | null) => void;
  onRowWidthChange: (widthM: number) => void;
  onAdd: (kind: SegmentKind) => void;
  onResize: (id: string, deltaM: number) => void;
  onDirectionChange: (id: string, direction: LaneDirection | null) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onMirror: () => void;
}

const ROW_PRESETS = [12, 15, 20, 30] as const;

const ADD_GROUPS: { id: "pedestrian" | "transit" | "motor"; kinds: SegmentKind[] }[] = [
  { id: "pedestrian", kinds: ["sidewalk", "marked-sidewalk", "arcade", "buffer", "refuge-island"] },
  { id: "transit", kinds: ["bike-lane-protected", "bike-lane-painted", "bus-lane", "lrt-lane"] },
  { id: "motor", kinds: ["motor-lane", "scooter-lane", "left-turn-lane", "curb-zone", "bus-bay"] },
];

const CARD_BUTTON =
  "min-h-9 min-w-9 shrink-0 rounded-sm border border-(--field-border) bg-(--bg) text-xs aria-disabled:opacity-35";

export function SegmentEditor({
  design,
  metrics,
  selectedId,
  onSelect,
  onRowWidthChange,
  onAdd,
  onResize,
  onDirectionChange,
  onMove,
  onRemove,
  onMirror,
}: SegmentEditorProps) {
  const t = useT();
  const e = t.editor;
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const directions = resolveDirections(design.segments);
  const [showAddPalette, setShowAddPalette] = useState(false);
  const cardsRef = useRef<HTMLDivElement>(null);

  function endDrag() {
    setDragIndex(null);
    setDragOverIndex(null);
  }

  function removeAndKeepFocus(index: number) {
    const target = design.segments[index];
    const neighbor = design.segments[index + 1] ?? design.segments[index - 1];
    if (!target || !neighbor) return;
    // 被刪的卡片會帶走焦點，先移到隔壁卡片的刪除鈕
    const next = cardsRef.current?.querySelector<HTMLButtonElement>(
      `[data-remove-id="${neighbor.id}"]`,
    );
    // 手機上隔壁卡片是收合的，要先展開才能接焦點
    if (next && next.offsetParent === null) flushSync(() => onSelect(neighbor.id));
    next?.focus();
    onRemove(target.id);
  }

  const usedPct = Math.min(100, (metrics.usedWidthM / design.rowWidthM) * 100);
  const overflow = metrics.remainingWidthM < 0;

  return (
    <section
      aria-label={e.region}
      className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-5"
    >
      {/* Row width & quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-(--border) pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-(--muted)">{e.rowWidth}</span>
          {ROW_PRESETS.map((w) => {
            const active = design.rowWidthM === w;
            return (
              <button
                key={w}
                type="button"
                onClick={() => onRowWidthChange(w)}
                aria-pressed={active}
                className={`min-h-10 rounded-sm border px-3 font-mono text-xs transition-colors ${
                  active
                    ? "border-(--accent) bg-(--accent) text-(--bg)"
                    : "border-(--field-border) bg-(--bg) text-(--text) hover:border-(--accent)"
                }`}
              >
                {w}m
              </button>
            );
          })}
          <label className="inline-flex items-center gap-1.5 text-xs text-(--muted)">
            <span className="sr-only">{e.customRowWidth}</span>
            <DraftInput
              type="number"
              min={8}
              max={40}
              step={0.5}
              value={String(design.rowWidthM)}
              onCommit={(text) => {
                const v = Number(text);
                if (Number.isFinite(v) && v >= 8 && v <= 40) onRowWidthChange(v);
              }}
              aria-label={e.customRowWidth}
              className="min-h-10 w-20 rounded-sm border border-(--field-border) bg-(--bg) px-2 font-mono text-xs text-(--text)"
            />
            <span>m</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onMirror}
            className="min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs text-(--text) hover:border-(--accent)"
          >
            {e.mirror}
          </button>
          <button
            type="button"
            onClick={() => setShowAddPalette((v) => !v)}
            aria-expanded={showAddPalette}
            className="min-h-10 rounded-sm border border-(--accent) bg-(--accent) px-3.5 text-xs font-medium text-(--bg)"
          >
            {showAddPalette ? e.paletteClose : e.paletteOpen}
          </button>
        </div>
      </div>

      {/* ROW usage progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-(--muted)">{e.progress}</span>
          <span
            className={`font-mono font-medium ${
              overflow ? "text-(--warn)" : "text-(--text)"
            }`}
          >
            {e.used(
              metrics.usedWidthM.toFixed(2),
              design.rowWidthM.toFixed(1),
              overflow
                ? e.over(Math.abs(metrics.remainingWidthM).toFixed(2))
                : metrics.remainingWidthM === 0
                  ? e.full
                  : e.remaining(metrics.remainingWidthM.toFixed(2)),
            )}
          </span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-(--bg) border border-(--border)"
          role="progressbar"
          aria-valuenow={metrics.usedWidthM}
          aria-valuemin={0}
          aria-valuemax={design.rowWidthM}
          aria-label={e.progressLabel}
        >
          <div
            style={{ width: `${usedPct}%` }}
            className={`h-full transition-[width] ${
              overflow ? "bg-(--warn)" : "bg-(--accent)"
            }`}
          />
        </div>
      </div>

      {/* Add segment palette */}
      {showAddPalette && (
        <div className="rounded-sm border border-(--border) bg-(--bg) p-4 space-y-3">
          {ADD_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1.5">
              <p className="text-[11px] font-medium text-(--muted)">{e.groups[group.id]}</p>
              <div className="flex flex-wrap gap-2">
                {group.kinds.map((kind) => {
                  const spec = SEGMENT_CATALOG[kind];
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onAdd(kind)}
                      className="min-h-10 rounded-sm border border-(--field-border) bg-(--surface) px-3 py-1.5 text-left text-xs hover:border-(--accent)"
                    >
                      <span className="font-medium text-(--text)">{t.segments[kind].name}</span>
                      <span className="ml-1.5 font-mono text-[11px] text-(--muted)">
                        {spec.defaultWidthM}m
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Segment strip cards (drag + keyboard accessible controls) */}
      <div className="space-y-2">
        <p className="text-[11px] text-(--muted)">
          <span className="sm:hidden">{e.hintNarrow}</span>
          <span className="max-sm:hidden">
            {e.hintWide}
          </span>
        </p>
        <div ref={cardsRef} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {design.segments.map((seg, index) => {
            const spec = SEGMENT_CATALOG[seg.kind];
            const { name, alt } = t.segments[seg.kind];
            const isSelected = selectedId === seg.id;
            const canShrink = seg.widthM > spec.minWidthM;
            const canGrow = seg.widthM < spec.maxWidthM;
            // 往右拖會插在目標後面，往左拖會插在目標前面
            const dropEdge =
              dragIndex === null || dragOverIndex !== index || dragIndex === index
                ? null
                : dragIndex < index
                  ? "after"
                  : "before";

            return (
              <div
                key={seg.id}
                draggable
                data-segment-id={seg.id}
                data-drop-edge={dropEdge ?? undefined}
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(index);
                }}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    onMove(dragIndex, index);
                  }
                  endDrag();
                }}
                onDragEnd={endDrag}
                onClick={() => onSelect(seg.id)}
                className={`relative rounded-sm border px-3 py-2 transition-colors sm:py-3 ${dragIndex === index ? "opacity-50" : ""} ${
                  isSelected
                    ? "border-(--accent) bg-(--accent-lt)"
                    : "border-(--border) bg-(--bg) hover:border-(--field-border)"
                }`}
              >
                {dropEdge && (
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 w-1 rounded-full bg-(--accent) ${
                      dropEdge === "after" ? "-right-1.5" : "-left-1.5"
                    }`}
                  />
                )}
                {/* 第一列永遠顯示；手機上只有選取中的卡片展開第二列 */}
                <div className="flex items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[10px] text-(--muted)">
                        #{index + 1}
                      </span>
                      <span className="text-xs font-medium text-(--text)">{name}</span>
                    </div>
                    <p className="font-mono text-[11px] text-(--muted)">
                      {seg.widthM.toFixed(2)} m
                      {alt && <span className="max-sm:hidden"> · {alt}</span>}
                    </p>
                  </div>
                  {/* 到底時用 aria-disabled 而非 disabled，否則鍵盤焦點會被踢掉；範圍由 domain 層夾住 */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onResize(seg.id, -spec.stepM);
                    }}
                    aria-disabled={!canShrink}
                    aria-label={e.narrower(name, spec.stepM)}
                    className={`${CARD_BUTTON} font-mono`}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onResize(seg.id, spec.stepM);
                    }}
                    aria-disabled={!canGrow}
                    data-grow-id={seg.id}
                    aria-label={e.wider(name, spec.stepM)}
                    className={`${CARD_BUTTON} font-mono`}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(isSelected ? null : seg.id);
                    }}
                    aria-expanded={isSelected}
                    aria-controls={`segment-more-${seg.id}`}
                    aria-label={e.more(index + 1, name)}
                    className={`${CARD_BUTTON} sm:hidden`}
                  >
                    {isSelected ? "▴" : "▾"}
                  </button>
                </div>

                <div
                  id={`segment-more-${seg.id}`}
                  className={`mt-2 flex items-center gap-1 ${isSelected ? "" : "max-sm:hidden"}`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMove(index, index - 1);
                    }}
                    aria-disabled={index === 0}
                    aria-label={e.moveLeft(name)}
                    className={CARD_BUTTON}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMove(index, index + 1);
                    }}
                    aria-disabled={index === design.segments.length - 1}
                    aria-label={e.moveRight(name)}
                    className={CARD_BUTTON}
                  >
                    →
                  </button>
                  {spec.hasDirection && (
                    <label className="ml-1 flex items-center gap-1.5 text-[11px] text-(--muted)">
                      <span>{e.direction}</span>
                      <select
                        value={seg.direction ?? "auto"}
                        onChange={(e) => {
                          const value = e.target.value;
                          onDirectionChange(
                            seg.id,
                            value === "up" || value === "down" || value === "bi" ? value : null,
                          );
                        }}
                        aria-label={e.directionLabel(index + 1, name)}
                        className="min-h-9 rounded-sm border border-(--field-border) bg-(--bg) px-1.5 text-[11px] text-(--text)"
                      >
                        <option value="auto">
                          {e.auto(seg.direction ? "" : DIRECTION_ARROWS[directions[index] ?? "bi"])}
                        </option>
                        <option value="up">{e.up}</option>
                        <option value="down">{e.down}</option>
                        <option value="bi">{e.bi}</option>
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAndKeepFocus(index);
                    }}
                    data-remove-id={seg.id}
                    aria-disabled={design.segments.length <= 1}
                    aria-label={e.remove(index + 1, name)}
                    className={`${CARD_BUTTON} ml-auto text-(--muted) hover:border-(--warn) hover:text-(--warn)`}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
