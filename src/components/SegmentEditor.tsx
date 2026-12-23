"use client";

import { useRef, useState } from "react";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import type { SegmentKind, StreetDesign, StreetMetrics } from "@/domain/types";
import { DraftInput } from "./DraftInput";

interface SegmentEditorProps {
  design: StreetDesign;
  metrics: StreetMetrics;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRowWidthChange: (widthM: number) => void;
  onAdd: (kind: SegmentKind) => void;
  onResize: (id: string, deltaM: number) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onMirror: () => void;
}

const ROW_PRESETS = [12, 15, 20, 30] as const;

const ADD_GROUPS: { title: string; kinds: SegmentKind[] }[] = [
  {
    title: "行人與緩衝",
    kinds: ["sidewalk", "marked-sidewalk", "arcade", "buffer", "refuge-island"],
  },
  {
    title: "自行車與大眾運輸",
    kinds: ["bike-lane-protected", "bike-lane-painted", "bus-lane", "lrt-lane"],
  },
  {
    title: "機動車與路側",
    kinds: ["motor-lane", "curb-zone"],
  },
];

export function SegmentEditor({
  design,
  metrics,
  selectedId,
  onSelect,
  onRowWidthChange,
  onAdd,
  onResize,
  onMove,
  onRemove,
  onMirror,
}: SegmentEditorProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [showAddPalette, setShowAddPalette] = useState(false);
  const cardsRef = useRef<HTMLDivElement>(null);

  function removeAndKeepFocus(index: number) {
    const target = design.segments[index];
    const neighbor = design.segments[index + 1] ?? design.segments[index - 1];
    if (!target || !neighbor) return;
    // 被刪的卡片會帶走焦點，先移到隔壁卡片的刪除鈕
    cardsRef.current
      ?.querySelector<HTMLButtonElement>(`[data-remove-id="${neighbor.id}"]`)
      ?.focus();
    onRemove(target.id);
  }

  const usedPct = Math.min(100, (metrics.usedWidthM / design.rowWidthM) * 100);
  const overflow = metrics.remainingWidthM < 0;

  return (
    <section
      aria-label="街道斷面編輯器"
      className="rounded-sm border border-(--border) bg-(--surface) p-5 space-y-5"
    >
      {/* Row width & quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-(--border) pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-(--muted)">路權寬度</span>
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
            <span className="sr-only">自訂路權寬度（公尺）</span>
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
              aria-label="自訂路權寬度（公尺）"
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
            左右對稱鏡像
          </button>
          <button
            type="button"
            onClick={() => setShowAddPalette((v) => !v)}
            aria-expanded={showAddPalette}
            className="min-h-10 rounded-sm border border-(--accent) bg-(--accent) px-3.5 text-xs font-medium text-(--bg)"
          >
            {showAddPalette ? "收合元件庫" : "+ 新增街道元件"}
          </button>
        </div>
      </div>

      {/* ROW usage progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-(--muted)">路權配置進度</span>
          <span
            className={`font-mono font-medium ${
              overflow ? "text-(--warn)" : "text-(--text)"
            }`}
          >
            已用 {metrics.usedWidthM.toFixed(2)} m / {design.rowWidthM.toFixed(1)} m（
            {overflow
              ? `超出 ${Math.abs(metrics.remainingWidthM).toFixed(2)} m`
              : metrics.remainingWidthM === 0
                ? "剛好排滿"
                : `剩餘 ${metrics.remainingWidthM.toFixed(2)} m`}
            ）
          </span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-(--bg) border border-(--border)"
          role="progressbar"
          aria-valuenow={metrics.usedWidthM}
          aria-valuemin={0}
          aria-valuemax={design.rowWidthM}
          aria-label="已使用路權寬度"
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
            <div key={group.title} className="space-y-1.5">
              <p className="text-[11px] font-medium text-(--muted)">{group.title}</p>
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
                      <span className="font-medium text-(--text)">{spec.zh}</span>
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
          可拖曳排序，或使用「←／→」與「−／+」以純鍵盤與觸控精調（由左至右對應斷面圖）。
        </p>
        <div ref={cardsRef} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {design.segments.map((seg, index) => {
            const spec = SEGMENT_CATALOG[seg.kind];
            const isSelected = selectedId === seg.id;
            const canShrink = seg.widthM > spec.minWidthM;
            const canGrow = seg.widthM < spec.maxWidthM;

            return (
              <div
                key={seg.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    onMove(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                onClick={() => onSelect(seg.id)}
                className={`rounded-sm border p-3 transition-colors ${
                  isSelected
                    ? "border-(--accent) bg-(--accent-lt)"
                    : "border-(--border) bg-(--bg) hover:border-(--field-border)"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-(--muted)">
                        #{index + 1}
                      </span>
                      <span className="text-xs font-medium text-(--text)">
                        {spec.zh}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-(--muted)">
                      {seg.widthM.toFixed(2)} m · {spec.en}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAndKeepFocus(index);
                    }}
                    data-remove-id={seg.id}
                    aria-disabled={design.segments.length <= 1}
                    aria-label={`刪除第 ${index + 1} 段 ${spec.zh}`}
                    className="min-h-8 min-w-8 rounded-sm border border-(--border) bg-(--bg) text-xs text-(--muted) hover:border-(--warn) hover:text-(--warn) aria-disabled:opacity-35"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-1.5">
                  {/* 到底時用 aria-disabled 而非 disabled，否則鍵盤焦點會被踢掉；範圍由 domain 層夾住 */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMove(index, index - 1);
                      }}
                      aria-disabled={index === 0}
                      aria-label={`將 ${spec.zh} 左移`}
                      className="min-h-9 min-w-9 rounded-sm border border-(--field-border) bg-(--bg) text-xs aria-disabled:opacity-35"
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
                      aria-label={`將 ${spec.zh} 右移`}
                      className="min-h-9 min-w-9 rounded-sm border border-(--field-border) bg-(--bg) text-xs aria-disabled:opacity-35"
                    >
                      →
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResize(seg.id, -spec.stepM);
                      }}
                      aria-disabled={!canShrink}
                      aria-label={`縮窄 ${spec.zh} ${spec.stepM} 公尺`}
                      className="min-h-9 min-w-9 rounded-sm border border-(--field-border) bg-(--bg) font-mono text-xs aria-disabled:opacity-35"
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
                      aria-label={`加寬 ${spec.zh} ${spec.stepM} 公尺`}
                      className="min-h-9 min-w-9 rounded-sm border border-(--field-border) bg-(--bg) font-mono text-xs aria-disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
