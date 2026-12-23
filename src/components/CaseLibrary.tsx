"use client";

import { useState } from "react";
import { CASE_BANDS, SCHEMATIC_LABEL, STREET_CASES, type CaseBandId, type StreetCase } from "@/domain/cases";

interface CaseLibraryProps {
  onLoad: (streetCase: StreetCase, side: "before" | "after") => void;
  onCompare: (streetCase: StreetCase) => void;
}

const BUTTON =
  "min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)";

export function CaseLibrary({ onLoad, onCompare }: CaseLibraryProps) {
  const [open, setOpen] = useState(false);
  const [band, setBand] = useState<CaseBandId | "all">("all");
  const cases = STREET_CASES.filter((c) => band === "all" || c.band === band);

  return (
    <section aria-label="案例庫" className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="case-library"
        className={BUTTON}
      >
        案例庫（依路寬分類，{STREET_CASES.length} 組前後對照）
      </button>
      {open && (
        <div
          id="case-library"
          className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4"
        >
          <p className="text-[11px] leading-relaxed text-(--muted)">
            所有案例都是{SCHEMATIC_LABEL}。地名只代表靈感來源，寬度與配置由本工具設定，不代表該路段的現況或規劃。
          </p>
          <div role="group" aria-label="依路寬篩選" className="flex flex-wrap gap-2">
            {[{ id: "all" as const, label: "全部" }, ...CASE_BANDS].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={band === item.id}
                onClick={() => setBand(item.id)}
                className={`min-h-9 rounded-sm border px-3 text-xs ${
                  band === item.id
                    ? "border-(--accent) bg-(--accent) text-(--bg)"
                    : "border-(--field-border) bg-(--bg) text-(--text)"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {cases.map((c) => (
              <li
                key={c.id}
                className="space-y-2 rounded-sm border border-(--border) bg-(--bg) p-3 text-xs"
              >
                <h3 className="font-medium">{c.title}</h3>
                <p className="font-mono text-[11px] text-(--accent)">
                  {c.after.rowWidthM} m · {c.status}
                </p>
                <p className="leading-relaxed text-(--muted)">{c.summary}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onLoad(c, "before")}
                    aria-label={`${c.title}：載入改善前`}
                    className={BUTTON}
                  >
                    改善前
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoad(c, "after")}
                    aria-label={`${c.title}：載入改善後`}
                    className={BUTTON}
                  >
                    改善後
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompare(c)}
                    aria-label={`${c.title}：前後對照`}
                    className={BUTTON}
                  >
                    前後對照
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
