"use client";

import { useEffect, useRef } from "react";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import { RULE_LIST, type RuleId } from "@/domain/rules";
import { useT } from "@/i18n/context";

interface ModelReferenceModalProps {
  open: boolean;
  /** 從某條診斷點進來時，捲到並標示那條規則 */
  focusedRule: RuleId | null;
  onClose: () => void;
}

export function ModelReferenceModal({ open, focusedRule, onClose }: ModelReferenceModalProps) {
  const t = useT();
  const m = t.model;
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
            {m.title}
          </h2>
          <p className="mt-1 text-xs text-(--muted)">
            {m.intro}
          </p>
          <p className="mt-1 text-xs text-(--muted)">{t.disclaimer}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={m.close}
          className="min-h-10 min-w-10 rounded-sm border border-(--field-border) bg-(--surface) text-sm"
        >
          ×
        </button>
      </div>

      <div className="mt-4 space-y-5 text-xs leading-relaxed">
        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">{m.core}</h3>
          <ul className="list-disc space-y-1 pl-5 text-(--muted)">
            {m.bullets.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">{m.rulesHeading}</h3>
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
                  {t.rules[rule.id].title}
                  <span className="ml-2 font-mono text-[11px] font-normal text-(--muted)">
                    {t.ruleStatus[rule.status]}
                  </span>
                </p>
                <p className="text-(--muted)">{m.condition(t.rules[rule.id].condition)}</p>
                <p className="text-(--muted)">
                  {m.basis(t.rules[rule.id].basis)}
                  {rule.url && (
                    <>
                      {" "}
                      <a
                        href={rule.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={m.openSourceLabel(t.rules[rule.id].title)}
                        className="underline underline-offset-4 hover:text-(--accent)"
                      >
                        {m.openSource}
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-medium text-(--text)">{m.baseHeading}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-(--border) text-(--muted)">
                  <th className="py-2 pr-3 font-medium">{m.thSegment}</th>
                  <th className="py-2 pr-3 font-medium">{m.thBase}</th>
                  <th className="py-2 font-medium">{m.thSource}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border)">
                {Object.values(SEGMENT_CATALOG).map((spec) => (
                  <tr key={spec.kind}>
                    <td className="py-2 pr-3 font-medium text-(--text)">{t.segments[spec.kind].name}</td>
                    <td className="py-2 pr-3 font-mono text-(--text)">
                      {spec.basePphpd > 0 ? spec.basePphpd.toLocaleString(t.locale) : "—"}
                    </td>
                    <td className="py-2 text-(--muted)">{t.segments[spec.kind].note}</td>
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
