"use client";

import { SEGMENT_CATALOG } from "@/domain/catalog";
import type { SegmentKind, StreetDesign } from "@/domain/types";

interface StreetCrossSectionSvgProps {
  design: StreetDesign;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  compact?: boolean;
  svgId?: string;
}

const VIEW_W = 960;
const BLDG_W = 52;
const ROAD_X = BLDG_W;
const ROAD_W = VIEW_W - BLDG_W * 2;
const GROUND_Y = 178;

function surfaceFill(kind: SegmentKind): string {
  switch (kind) {
    case "sidewalk":
      return "var(--svg-sidewalk)";
    case "marked-sidewalk":
      return "var(--svg-marked)";
    case "arcade":
      return "var(--svg-arcade)";
    case "buffer":
    case "refuge-island":
      return "var(--svg-green)";
    case "bike-lane-protected":
    case "bike-lane-painted":
      return "var(--svg-bike)";
    case "bus-lane":
      return "var(--svg-bus)";
    case "lrt-lane":
      return "var(--svg-lrt)";
    case "curb-zone":
      return "var(--svg-curb)";
    case "motor-lane":
      return "var(--svg-road)";
  }
}

function isRaised(kind: SegmentKind): boolean {
  return kind === "sidewalk" || kind === "buffer" || kind === "refuge-island";
}

function SegmentIllustration({
  kind,
  cx,
  w,
  y,
}: {
  kind: SegmentKind;
  cx: number;
  w: number;
  y: number;
}) {
  const scale = Math.min(1, Math.max(0.55, w / 58));

  switch (kind) {
    case "sidewalk":
    case "marked-sidewalk":
    case "arcade":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {kind === "arcade" && (
            <g stroke="var(--svg-ink)" strokeWidth="1.2" fill="none" opacity="0.55">
              <line x1={-w / (2 * scale) + 4} y1="-64" x2={w / (2 * scale) - 4} y2="-64" />
              <line x1={w / (2 * scale) - 8} y1="-64" x2={w / (2 * scale) - 8} y2="0" />
            </g>
          )}
          {/* Minimalist pedestrian silhouette */}
          <circle cx="0" cy="-34" r="4.2" fill="var(--svg-ink)" />
          <path
            d="M -4 -26 C -4 -28 4 -28 4 -26 L 5 -13 L 3 -13 L 3 -1 L 0.6 -1 L 0.6 -12 L -0.6 -12 L -0.6 -1 L -3 -1 L -3 -13 L -5 -13 Z"
            fill="var(--svg-ink)"
          />
        </g>
      );

    case "buffer":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Minimalist street tree */}
          <line x1="0" y1="0" x2="0" y2="-46" stroke="var(--svg-ink)" strokeWidth="2" />
          <circle
            cx="0"
            cy="-56"
            r="17"
            fill="var(--svg-green)"
            stroke="var(--svg-ink)"
            strokeWidth="1.2"
          />
          <line x1="0" y1="-44" x2="-6" y2="-52" stroke="var(--svg-ink)" strokeWidth="1" />
          <line x1="0" y1="-48" x2="6" y2="-55" stroke="var(--svg-ink)" strokeWidth="1" />
        </g>
      );

    case "refuge-island":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Refuge bollard + waiting pedestrian */}
          <rect
            x="-12"
            y="-18"
            width="3.5"
            height="18"
            rx="1"
            fill="var(--svg-accent)"
          />
          <circle cx="4" cy="-32" r="3.8" fill="var(--svg-ink)" />
          <path
            d="M 0.5 -24 C 0.5 -26 7.5 -26 7.5 -24 L 8 -12 L 6.2 -12 L 6.2 -1 L 4.4 -1 L 4.4 -11 L 3.6 -11 L 3.6 -1 L 1.8 -1 L 1.8 -12 L 0 -12 Z"
            fill="var(--svg-ink)"
          />
        </g>
      );

    case "bike-lane-protected":
    case "bike-lane-painted":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Cyclist front elevation */}
          <line x1="0" y1="-16" x2="0" y2="-2" stroke="var(--svg-accent)" strokeWidth="2.2" />
          <line x1="-9" y1="-21" x2="9" y2="-21" stroke="var(--svg-accent)" strokeWidth="1.8" />
          <circle cx="0" cy="-33" r="3.8" fill="var(--svg-accent)" />
          <path
            d="M -4 -26 L 4 -26 L 3 -16 L -3 -16 Z"
            fill="var(--svg-accent)"
          />
        </g>
      );

    case "bus-lane":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* City bus front silhouette */}
          <rect
            x="-21"
            y="-54"
            width="42"
            height="46"
            rx="5"
            fill="var(--svg-bg)"
            stroke="var(--svg-accent)"
            strokeWidth="1.8"
          />
          <rect
            x="-17"
            y="-48"
            width="34"
            height="19"
            rx="2"
            fill="var(--svg-accent)"
            opacity="0.18"
            stroke="var(--svg-accent)"
            strokeWidth="1"
          />
          <text
            x="0"
            y="-50.5"
            textAnchor="middle"
            fontSize="6"
            fontFamily="monospace"
            fill="var(--svg-accent)"
          >
            BUS
          </text>
          <circle cx="-13" cy="-16" r="2.4" fill="var(--svg-accent)" />
          <circle cx="13" cy="-16" r="2.4" fill="var(--svg-accent)" />
          <rect x="-17" y="-8" width="6" height="8" rx="1" fill="var(--svg-ink)" />
          <rect x="11" y="-8" width="6" height="8" rx="1" fill="var(--svg-ink)" />
        </g>
      );

    case "lrt-lane":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Steel rails */}
          <rect x="-12" y="-1" width="3" height="3" fill="var(--svg-ink)" />
          <rect x="9" y="-1" width="3" height="3" fill="var(--svg-ink)" />
          {/* Kaohsiung-style catenary-free sleek LRT front */}
          <path
            d="M -18 -54 Q 0 -60 18 -54 L 20 -10 Q 20 -6 16 -6 L -16 -6 Q -20 -6 -20 -10 Z"
            fill="var(--svg-bg)"
            stroke="var(--svg-accent)"
            strokeWidth="1.8"
          />
          <path
            d="M -14 -47 Q 0 -51 14 -47 L 15 -26 L -15 -26 Z"
            fill="var(--svg-accent)"
            opacity="0.22"
            stroke="var(--svg-accent)"
            strokeWidth="1"
          />
          <text
            x="0"
            y="-15"
            textAnchor="middle"
            fontSize="6.5"
            fontFamily="monospace"
            fill="var(--svg-accent)"
          >
            LRT
          </text>
          <circle cx="-12" cy="-14" r="2" fill="var(--svg-accent)" />
          <circle cx="12" cy="-14" r="2" fill="var(--svg-accent)" />
        </g>
      );

    case "curb-zone":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale * 0.88})`}>
          {/* Delivery / parked van silhouette */}
          <rect
            x="-17"
            y="-36"
            width="34"
            height="28"
            rx="4"
            fill="var(--svg-bg)"
            stroke="var(--svg-muted)"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <rect
            x="-13"
            y="-31"
            width="26"
            height="11"
            rx="1.5"
            fill="var(--svg-muted)"
            opacity="0.16"
          />
          <rect x="-14" y="-8" width="5" height="8" rx="1" fill="var(--svg-muted)" />
          <rect x="9" y="-8" width="5" height="8" rx="1" fill="var(--svg-muted)" />
        </g>
      );

    case "motor-lane":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Minimalist sedan front silhouette */}
          <path
            d="M -14 -31 L -10 -41 L 10 -41 L 14 -31 L 20 -28 L 20 -9 L -20 -9 L -20 -28 Z"
            fill="var(--svg-bg)"
            stroke="var(--svg-ink)"
            strokeWidth="1.5"
          />
          <path
            d="M -11 -31 L -8 -38 L 8 -38 L 11 -31 Z"
            fill="var(--svg-ink)"
            opacity="0.12"
          />
          <circle cx="-13" cy="-18" r="2.2" fill="var(--svg-ink)" />
          <circle cx="13" cy="-18" r="2.2" fill="var(--svg-ink)" />
          <rect x="-17" y="-9" width="6" height="9" rx="1" fill="var(--svg-ink)" />
          <rect x="11" y="-9" width="6" height="9" rx="1" fill="var(--svg-ink)" />
        </g>
      );
  }
}

export function StreetCrossSectionSvg({
  design,
  selectedId,
  onSelect,
  compact = false,
  svgId,
}: StreetCrossSectionSvgProps) {
  const totalUsed = design.segments.reduce((sum, s) => sum + s.widthM, 0);
  const scaleWidthM = Math.max(design.rowWidthM, totalUsed);
  const pxPerMeter = ROAD_W / scaleWidthM;
  const viewH = compact ? 254 : 276;

  const summary = design.segments
    .map((s) => `${SEGMENT_CATALOG[s.kind].zh} ${s.widthM} 公尺`)
    .join("、");

  let cursorX = ROAD_X;

  return (
    <svg
      id={svgId}
      viewBox={`0 0 ${VIEW_W} ${viewH}`}
      role="img"
      aria-label={`${design.name}（路權 ${design.rowWidthM} 公尺）：由左至右為 ${summary}`}
      className={`h-auto w-full min-w-[720px] select-none ${compact ? "lg:min-w-0" : ""}`}
    >
      {/* Paper canvas backdrop */}
      <rect x="0" y="0" width={VIEW_W} height={viewH} fill="var(--svg-bg)" rx="4" />

      {/* Subtle architectural elevation grid */}
      <line
        x1={ROAD_X}
        y1="32"
        x2={ROAD_X + ROAD_W}
        y2="32"
        stroke="var(--svg-grid)"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <line
        x1={ROAD_X}
        y1="96"
        x2={ROAD_X + ROAD_W}
        y2="96"
        stroke="var(--svg-grid)"
        strokeWidth="1"
        strokeDasharray="3 4"
      />

      {/* Left & Right building silhouettes marking ROW edge */}
      <g fill="var(--svg-bldg)" stroke="var(--svg-grid)" strokeWidth="1">
        <rect x="0" y="20" width={BLDG_W} height={GROUND_Y - 20} />
        <rect x={VIEW_W - BLDG_W} y="34" width={BLDG_W} height={GROUND_Y - 34} />
      </g>
      <g fill="var(--svg-bg)" opacity="0.7">
        {[42, 74, 106, 138].map((wy) => (
          <g key={wy}>
            <rect x="12" y={wy} width="10" height="16" />
            <rect x="30" y={wy} width="10" height="16" />
            <rect x={VIEW_W - 40} y={wy + 12} width="10" height="14" />
            <rect x={VIEW_W - 22} y={wy + 12} width="10" height="14" />
          </g>
        ))}
      </g>

      {/* ROW boundary vertical dashed lines */}
      <line
        x1={ROAD_X}
        y1="12"
        x2={ROAD_X}
        y2={GROUND_Y + 34}
        stroke="var(--svg-muted)"
        strokeWidth="1"
        strokeDasharray="4 3"
      />
      <line
        x1={ROAD_X + design.rowWidthM * pxPerMeter}
        y1="12"
        x2={ROAD_X + design.rowWidthM * pxPerMeter}
        y2={GROUND_Y + 34}
        stroke="var(--svg-muted)"
        strokeWidth="1"
        strokeDasharray="4 3"
      />

      {/* Segments */}
      {design.segments.map((seg) => {
        const spec = SEGMENT_CATALOG[seg.kind];
        const segW = seg.widthM * pxPerMeter;
        const x = cursorX;
        cursorX += segW;
        const raised = isRaised(seg.kind);
        const topY = raised ? GROUND_Y - 8 : GROUND_Y;
        const slabH = raised ? 20 : 12;
        const isSelected = selectedId === seg.id;
        const cx = x + segW / 2;

        return (
          <g
            key={seg.id}
            onClick={onSelect ? () => onSelect(seg.id) : undefined}
            className={onSelect ? "cursor-pointer" : undefined}
          >
            {/* Interactive hover/selection tint */}
            {isSelected && (
              <rect
                data-sel="tint"
                x={x + 1}
                y={18}
                width={Math.max(0, segW - 2)}
                height={GROUND_Y - 18}
                fill="var(--svg-accent)"
                opacity="0.09"
              />
            )}

            {/* Ground / curb slab */}
            <rect
              data-sel={isSelected ? "slab" : undefined}
              x={x}
              y={topY}
              width={segW}
              height={slabH}
              fill={surfaceFill(seg.kind)}
              stroke={isSelected ? "var(--svg-accent)" : "var(--svg-grid)"}
              strokeWidth={isSelected ? 1.8 : 0.8}
            />

            {/* Segment divider tick */}
            <line
              x1={x}
              y1={topY}
              x2={x}
              y2={GROUND_Y + 26}
              stroke="var(--svg-grid)"
              strokeWidth="0.8"
            />

            {/* Architectural icon */}
            <SegmentIllustration kind={seg.kind} cx={cx} w={segW} y={topY} />

            {/* Dimension tick & label */}
            <line
              data-sel={isSelected ? "dim" : undefined}
              x1={x + 2}
              y1={GROUND_Y + 22}
              x2={x + segW - 2}
              y2={GROUND_Y + 22}
              stroke={isSelected ? "var(--svg-accent)" : "var(--svg-muted)"}
              strokeWidth={isSelected ? 1.4 : 0.9}
            />
            <text
              data-sel={isSelected ? "label" : undefined}
              x={cx}
              y={GROUND_Y + 35}
              textAnchor="middle"
              fontSize={segW < 34 ? "9" : "10.5"}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={isSelected ? "var(--svg-accent)" : "var(--svg-ink)"}
              fontWeight={isSelected ? 600 : 400}
            >
              {seg.widthM}m
            </text>
            {!compact && segW >= 46 && (
              <text
                x={cx}
                y={GROUND_Y + 49}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--svg-muted)"
              >
                {segW < 76 ? spec.code.toUpperCase() : spec.zh}
              </text>
            )}
          </g>
        );
      })}

      {/* Remaining unallocated ROW hatch */}
      {totalUsed < design.rowWidthM && (
        <g>
          <rect
            x={cursorX}
            y={GROUND_Y}
            width={(design.rowWidthM - totalUsed) * pxPerMeter}
            height={12}
            fill="none"
            stroke="var(--svg-muted)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </g>
      )}

      {/* Total ROW engineering bracket */}
      <g stroke="var(--svg-ink)" strokeWidth="1">
        <line x1={ROAD_X} y1={viewH - 18} x2={ROAD_X + design.rowWidthM * pxPerMeter} y2={viewH - 18} />
        <line x1={ROAD_X} y1={viewH - 22} x2={ROAD_X} y2={viewH - 14} />
        <line
          x1={ROAD_X + design.rowWidthM * pxPerMeter}
          y1={viewH - 22}
          x2={ROAD_X + design.rowWidthM * pxPerMeter}
          y2={viewH - 14}
        />
      </g>
      <rect
        x={VIEW_W / 2 - 118}
        y={viewH - 26}
        width="236"
        height="16"
        fill="var(--svg-bg)"
      />
      <text
        x={VIEW_W / 2}
        y={viewH - 14}
        textAnchor="middle"
        fontSize="11"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill="var(--svg-ink)"
      >
        路權總寬 {design.rowWidthM.toFixed(1)} m（已用 {totalUsed.toFixed(2)} m）
      </text>
    </svg>
  );
}
