"use client";

import { useEffect, useRef } from "react";
import { SEGMENT_CATALOG } from "@/domain/catalog";

interface ModelReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export function ModelReferenceModal({ open, onClose }: ModelReferenceModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="model-ref-title"
      className="m-auto max-h-[85svh] w-[min(92vw,42rem)] overflow-y-auto rounded-sm border border-(--border) bg-(--bg) p-6 text-(--text) backdrop:bg-black/45"
    >
      <div className="flex items-start justify-between gap-4 border-b border-(--border) pb-4">
        <div>
          <h2 id="model-ref-title" className="text-base font-medium">
            運輸學公式、法規出處與模型假設
          </h2>
          <p className="mt-1 text-xs text-(--muted)">
            所有數字均區分「規範參考」與「模型假設」，完整清冊同步維護於 docs/MODEL.md。
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉視窗"
          className="min-h-10 min-w-10 rounded-sm border border-(--field-border) bg-(--surface) text-sm"
        >
          ×
        </button>
      </div>

      <div className="mt-4 space-y-5 text-xs leading-relaxed">
        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">核心幾何與過街假設</h3>
          <ul className="list-disc space-y-1 pl-5 text-(--muted)">
            <li>
              台灣市區標準車道寬 <code>3.25 m</code>（最小 <code>2.80 m</code>）：參考《市區道路及附屬工程設計規範》；<code>&gt;= 3.5 m</code> 標記為可評估車道瘦身（模型假設）。
            </li>
            <li>
              行人穿越速率：一般成人採 <code>1.2 m/s</code>、高齡者／嬰兒車採 <code>0.8 m/s</code>（模型假設，待補核對最新台灣設置規則原文）。
            </li>
            <li>
              Pedestrian LOS（A–F）：依雙向尖峰需求換算每公尺淨寬流率，屬 MVP 簡化分級（待對照《2022 臺灣公路容量手冊》與 HCM 第 18 章精確門檻表）。
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">各元件單向運人容量（PPHPD）基準與出處狀態</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-(--border) text-(--muted)">
                  <th className="py-2 pr-3 font-medium">元件</th>
                  <th className="py-2 pr-3 font-medium">基準運量</th>
                  <th className="py-2 font-medium">出處／狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border)">
                {Object.values(SEGMENT_CATALOG).map((spec) => (
                  <tr key={spec.kind}>
                    <td className="py-2 pr-3 font-medium text-(--text)">{spec.zh}</td>
                    <td className="py-2 pr-3 font-mono text-(--text)">
                      {spec.basePphpd > 0 ? spec.basePphpd.toLocaleString() : "—"}
                    </td>
                    <td className="py-2 text-(--muted)">{spec.sourceNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </dialog>
  );
}
