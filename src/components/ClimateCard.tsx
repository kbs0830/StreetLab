"use client";

import { useState } from "react";
import {
  CROWN_RADIUS_M,
  evaluateClimate,
  MIN_PLANTING_WIDTH_M,
  REFUGE_GREEN_FRACTION,
} from "@/domain/climate";
import type { StreetDesign } from "@/domain/types";

export function ClimateCard({ design }: { design: StreetDesign }) {
  const [permeableSidewalk, setPermeableSidewalk] = useState(false);
  const climate = evaluateClimate(design, { permeableSidewalk });

  return (
    <section
      aria-label="步行遮蔭與透水比例"
      className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5"
    >
      <h2 className="text-sm font-medium">步行遮蔭與透水 · Shade &amp; Permeability</h2>
      <dl className="grid grid-cols-3 gap-3">
        {[
          {
            label: "行人空間遮蔭率",
            value: climate.shadePct === null ? "—" : `${climate.shadePct}%`,
          },
          { label: "透水／綠地（占路權）", value: `${climate.permeablePct}%` },
          { label: "不透水鋪面", value: `${climate.pavedPct}%` },
        ].map((item) => (
          <div key={item.label} className="rounded-sm border border-(--border) bg-(--bg) p-3">
            <dt className="text-[11px] text-(--muted)">{item.label}</dt>
            <dd className="mt-1 font-mono text-lg font-medium">{item.value}</dd>
          </div>
        ))}
      </dl>
      <label className="flex min-h-8 items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={permeableSidewalk}
          onChange={(e) => setPermeableSidewalk(e.target.checked)}
          className="size-6 shrink-0 accent-(--accent)"
        />
        實體人行道採透水鋪面
      </label>
      <p className="text-[11px] leading-relaxed text-(--muted)">
        模型假設（未查證）：正午垂直投影；寬 {MIN_PLANTING_WIDTH_M} m
        以上的設施帶與庇護島種有連續行道樹，樹冠半徑 {CROWN_RADIUS_M} m；騎樓全部遮蔭。透水面積計入設施帶全寬與庇護島的{" "}
        {REFUGE_GREEN_FRACTION * 100}%，未配置的路寬視為不透水。
      </p>
    </section>
  );
}
