"use client";

import { useEffect, useRef } from "react";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import { DISCLAIMER } from "@/domain/disclaimer";
import { RULE_LIST, type RuleId } from "@/domain/rules";

interface ModelReferenceModalProps {
  open: boolean;
  /** 從某條診斷點進來時，捲到並標示那條規則 */
  focusedRule: RuleId | null;
  onClose: () => void;
}

export function ModelReferenceModal({ open, focusedRule, onClose }: ModelReferenceModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      if (focusedRule) {
        const target = dialog.querySelector<HTMLElement>(`#rule-${focusedRule}`);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center" });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, focusedRule]);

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
          <p className="mt-1 text-xs text-(--muted)">{DISCLAIMER}</p>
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
              車道最小寬：快速道路 <code>3.25 m</code>、主要／次要道路 <code>3.0 m</code>、服務道路 <code>2.8 m</code>（《市區道路及附屬工程設計標準》第 11 條）；<code>&gt;= 3.5 m</code> 標記為可評估車道瘦身（模型假設）。
            </li>
            <li>
              行人穿越速率：一般採 <code>1.0 m/s</code>（《道路交通標誌標線號誌設置規則》第 231 條）；高齡者／嬰兒車採 <code>0.8 m/s</code>，該條文是用於學童眾多地點，套用到高齡者屬模型假設。
            </li>
            <li>
              Pedestrian LOS（A–F）：門檻採《2022 年臺灣公路容量手冊》表 19.5 水平步道（商業區）。左右兩側各承擔一半需求、分開評級，取較差的一側；兩邊各扣 <code>0.3 m</code> 側向淨距（模型假設）。預設以整小時需求換算、未扣除障礙物占用寬度，結果會比手冊方法樂觀。
            </li>
            <li>
              庇護島：行人穿越道 <code>15 m</code> 以上宜設、<code>25 m</code> 以上應設（《市區道路及附屬工程設計規範》15.2.5）。
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">診斷規則與出處</h3>
          <ul className="space-y-2">
            {RULE_LIST.map((rule) => (
              <li
                key={rule.id}
                id={`rule-${rule.id}`}
                tabIndex={-1}
                className={`rounded-sm border p-2.5 ${
                  rule.id === focusedRule ? "border-(--accent) bg-(--accent-lt)" : "border-(--border)"
                }`}
              >
                <p className="font-medium text-(--text)">
                  {rule.title}
                  <span className="ml-2 font-mono text-[11px] font-normal text-(--muted)">
                    {rule.status}
                  </span>
                </p>
                <p className="text-(--muted)">條件：{rule.condition}</p>
                <p className="text-(--muted)">
                  依據：{rule.basis}
                  {rule.url && (
                    <>
                      {" "}
                      <a
                        href={rule.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${rule.title}：開啟原文`}
                        className="underline underline-offset-4 hover:text-(--accent)"
                      >
                        開啟原文
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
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
