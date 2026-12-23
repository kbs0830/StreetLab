"use client";

import { useState } from "react";
import { CHALLENGES, evaluateChallenge, type Challenge } from "@/domain/challenges";
import type { StreetDesign } from "@/domain/types";

interface ChallengePanelProps {
  design: StreetDesign;
  active: Challenge | null;
  onStart: (challenge: Challenge) => void;
  onExit: () => void;
  onCopyLink: () => void;
}

const BUTTON =
  "min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent)";

export function ChallengePanel({ design, active, onStart, onExit, onCopyLink }: ChallengePanelProps) {
  const [open, setOpen] = useState(false);
  const result = active ? evaluateChallenge(active, design) : null;

  return (
    <section aria-label="挑戰模式" className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="challenge-list"
        className={BUTTON}
      >
        路權改造挑戰（{CHALLENGES.length} 關）
      </button>
      {open && (
        <div
          id="challenge-list"
          className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4"
        >
          <p className="text-[11px] leading-relaxed text-(--muted)">
            門檻是遊戲規則，不是法規。開始挑戰會換成該關的起始斷面，可用「復原」回到原本的設計。
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {CHALLENGES.map((challenge, i) => (
              <li
                key={challenge.id}
                className="space-y-2 rounded-sm border border-(--border) bg-(--bg) p-3 text-xs"
              >
                <h3 className="font-medium">
                  關卡 {i + 1}：{challenge.title}
                </h3>
                <p className="leading-relaxed text-(--muted)">{challenge.summary}</p>
                <button
                  type="button"
                  onClick={() => {
                    onStart(challenge);
                    setOpen(false);
                  }}
                  aria-label={`開始挑戰：${challenge.title}`}
                  className={BUTTON}
                >
                  開始挑戰
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {active && result && (
        <div className="space-y-3 rounded-sm border border-(--accent) bg-(--surface) p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">{active.title}</h2>
            <p role="status" className="font-medium">
              {result.complete ? "全部通過" : "進行中"} {result.passed}／{result.results.length}
            </p>
          </div>
          <ul className="space-y-1.5">
            {result.results.map((rule) => (
              <li key={rule.label} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`w-4 shrink-0 font-mono font-bold ${rule.ok ? "text-(--accent)" : "text-(--warn)"}`}
                >
                  {rule.ok ? "✓" : "✗"}
                </span>
                <span>
                  <span className="sr-only">{rule.ok ? "通過：" : "未通過："}</span>
                  {rule.label}
                  <span className="ml-2 font-mono text-(--muted)">目前 {rule.value}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-(--muted)">
            以預設模型參數計算；遮蔭與透水為模型假設（未查證）。門檻是遊戲規則，不是法規。
          </p>
          <div className="flex flex-wrap gap-2">
            {result.complete && (
              <button type="button" onClick={onCopyLink} className={BUTTON}>
                複製挑戰連結
              </button>
            )}
            <button type="button" onClick={() => onStart(active)} className={BUTTON}>
              重新開始本關
            </button>
            <button type="button" onClick={onExit} className={BUTTON}>
              離開挑戰
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
