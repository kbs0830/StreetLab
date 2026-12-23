"use client";

import { useRef, type KeyboardEvent } from "react";

export const VIEWS = ["section", "junction"] as const;
export type View = (typeof VIEWS)[number];

const LABELS: Record<View, string> = { section: "斷面設計", junction: "路口安全檢視" };

export const viewTabId = (view: View) => `view-tab-${view}`;
export const viewPanelId = (view: View) => `view-panel-${view}`;

export function ViewTabs({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const refs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});

  function handleKey(event: KeyboardEvent) {
    const index = VIEWS.indexOf(view);
    const nextIndex = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: VIEWS.length - 1,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const next = VIEWS[(nextIndex + VIEWS.length) % VIEWS.length]!;
    onChange(next);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label="檢視方式" className="flex gap-2 border-b border-(--border)">
      {VIEWS.map((item) => (
        <button
          key={item}
          ref={(el) => {
            refs.current[item] = el;
          }}
          type="button"
          role="tab"
          id={viewTabId(item)}
          aria-selected={view === item}
          aria-controls={viewPanelId(item)}
          tabIndex={view === item ? 0 : -1}
          onClick={() => onChange(item)}
          onKeyDown={handleKey}
          className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-medium ${
            view === item
              ? "border-(--accent) text-(--accent)"
              : "border-transparent text-(--muted) hover:text-(--text)"
          }`}
        >
          {LABELS[item]}
        </button>
      ))}
    </div>
  );
}
