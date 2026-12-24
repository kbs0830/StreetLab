"use client";

import { useId } from "react";
import { evaluateClimate } from "@/domain/climate";
import { DIRECTION_ARROWS, resolveDirections } from "@/domain/direction";
import { fitSegmentName, staggerLabels } from "@/domain/label-layout";
import type { SegmentKind, StreetDesign } from "@/domain/types";
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";

interface StreetCrossSectionSvgProps {
  design: StreetDesign;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /**
   * wide：桌機與匯出用。
   * narrow：畫布較窄、字相對較大，手機不必左右捲就看得完；元件太窄達不到觸控目標尺寸，
   * 所以只提供點選，鍵盤與報讀軟體改用編輯卡片。
   */
  layout?: "wide" | "narrow";
  svgId?: string;
  className?: string;
  /** 疊上正午遮蔭範圍示意；匯出的圖跟著畫面 */
  showShade?: boolean;
}

const LAYOUTS = {
  wide: { viewW: 960, bldgW: 52, windowX: [12, 30], minIconScale: 0.55 },
  narrow: { viewW: 400, bldgW: 18, windowX: [4], minIconScale: 0.36 },
} as const;
const GROUND_Y = 178;
/** 寬度標註最多錯開三層，每層往下移 12 */
const LABEL_LEVELS = 3;
const LABEL_STEP = 12;
const NAME_SIZE = 9.5;
const NAME_LINE = 10.5;
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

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
    case "bus-bay":
      return "var(--svg-bus)";
    case "lrt-lane":
      return "var(--svg-lrt)";
    case "curb-zone":
      return "var(--svg-curb)";
    case "motor-lane":
    case "scooter-lane":
    case "left-turn-lane":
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
  minScale,
}: {
  kind: SegmentKind;
  cx: number;
  w: number;
  y: number;
  minScale: number;
}) {
  const scale = Math.min(1, Math.max(minScale, w / 58));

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
    case "bus-bay":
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
            {kind === "bus-bay" ? "STOP" : "BUS"}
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

    case "scooter-lane":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Scooter rider front elevation */}
          <circle cx="0" cy="-37" r="4.6" fill="var(--svg-ink)" />
          <path d="M -6 -30 L 6 -30 L 5 -18 L -5 -18 Z" fill="var(--svg-ink)" />
          <line x1="-10" y1="-23" x2="10" y2="-23" stroke="var(--svg-ink)" strokeWidth="1.8" />
          <path
            d="M -5 -20 L 5 -20 L 4 -7 L -4 -7 Z"
            fill="var(--svg-bg)"
            stroke="var(--svg-ink)"
            strokeWidth="1.3"
          />
          <rect x="-1.8" y="-8" width="3.6" height="8" rx="1" fill="var(--svg-ink)" />
        </g>
      );

    case "left-turn-lane":
      return (
        <g transform={`translate(${cx}, ${y}) scale(${scale})`}>
          {/* Left-turn arrow */}
          <path
            d="M 9 -8 L 9 -26 Q 9 -33 2 -33 L -8 -33"
            fill="none"
            stroke="var(--svg-ink)"
            strokeWidth="3.4"
          />
          <path d="M -17 -33 L -7 -40 L -7 -26 Z" fill="var(--svg-ink)" />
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
  layout = "wide",
  svgId,
  className = "",
  showShade = false,
}: StreetCrossSectionSvgProps) {
  const t = useT();
  const d = t.diagram;
  const hatchId = useId();
  const shadeId = useId();
  const { viewW: VIEW_W, bldgW: BLDG_W, windowX, minIconScale } = LAYOUTS[layout];
  const narrow = layout === "narrow";
  const ROAD_X = BLDG_W;
  const ROAD_W = VIEW_W - BLDG_W * 2;
  const totalUsed = design.segments.reduce((sum, s) => sum + s.widthM, 0);
  const pxPerMeter = ROAD_W / Math.max(design.rowWidthM, totalUsed);
  const rowEndX = ROAD_X + design.rowWidthM * pxPerMeter;
  const usedEndX = ROAD_X + totalUsed * pxPerMeter;
  // 容許浮點誤差，寬度剛好排滿時不算超出
  const overflowM = totalUsed - design.rowWidthM > 0.005 ? totalUsed - design.rowWidthM : 0;

  const directions = resolveDirections(design.segments);
  let cursorX = ROAD_X;
  const columns = design.segments.map((seg, index) => {
    const segW = seg.widthM * pxPerMeter;
    const x = cursorX;
    cursorX += segW;
    const fontSize = segW < 34 ? 9 : 10.5;
    const text = `${seg.widthM}m`;
    // 窄版省略單位，總寬那一行仍有 m
    const dimText = narrow ? String(seg.widthM) : text;
    return {
      seg,
      index,
      x,
      segW,
      cx: x + segW / 2,
      text,
      dimText,
      fontSize,
      // 等寬字每個字約 0.62 em
      labelW: dimText.length * fontSize * 0.62,
      nameLabel: fitSegmentName(t.segments[seg.kind], segW, NAME_SIZE),
      direction: directions[index] ?? null,
    };
  });
  const labelLevels = staggerLabels(
    columns.map(({ cx, labelW }) => ({ center: cx, width: labelW })),
    LABEL_LEVELS,
  );
  const deepest = Math.max(0, ...labelLevels.map((level) => level ?? 0));
  // 名稱排在所有寬度標註之下，直排時再把畫布加高
  const nameY = GROUND_Y + 49 + deepest * LABEL_STEP;
  // 名稱區的高度：橫排一行、中日文直排數行、拉丁字母轉 90 度時是整個字串的長度
  const nameHeight = Math.max(
    0,
    ...columns.map(({ nameLabel: { lines, rotated } }) =>
      rotated ? (lines[0]?.length ?? 0) * NAME_SIZE * 0.6 - NAME_LINE : (lines.length - 1) * NAME_LINE,
    ),
  );
  const viewH = nameY + nameHeight + 49;

  const summary = design.segments
    .map((s) => d.summaryItem(t.segments[s.kind].name, s.widthM))
    .join(d.summaryJoin);

  const total = d.total(design.rowWidthM.toFixed(1), totalUsed.toFixed(2));
  // 底板寬度依文字估算：中日文一個字寬，其餘約 0.6
  const plate =
    [...total].reduce((sum, c) => sum + (c.charCodeAt(0) > 0x2e80 ? 11 : 6.6), 0) + 12;

  return (
    <svg
      id={svgId}
      viewBox={`0 0 ${VIEW_W} ${viewH}`}
      // 有可操作的元件時不能用 img，否則輔助科技會把裡面的按鈕藏起來
      role={onSelect && !narrow ? "group" : "img"}
      aria-label={d.summary(
        displayName(t, design.name),
        design.rowWidthM,
        overflowM > 0 ? overflowM.toFixed(2) : null,
        summary,
      )}
      className={`h-auto w-full select-none ${className}`}
    >
      {/* Paper canvas backdrop */}
      <rect x="0" y="0" width={VIEW_W} height={viewH} fill="var(--svg-bg)" rx="4" />

      {/* Subtle architectural elevation grid */}
      {[32, 96].map((gridY) => (
        <line
          key={gridY}
          x1={ROAD_X}
          y1={gridY}
          x2={ROAD_X + ROAD_W}
          y2={gridY}
          stroke="var(--svg-grid)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
      ))}

      {/* Left & Right building silhouettes marking ROW edge */}
      <g fill="var(--svg-bldg)" stroke="var(--svg-grid)" strokeWidth="1">
        <rect x="0" y="20" width={BLDG_W} height={GROUND_Y - 20} />
        <rect x={VIEW_W - BLDG_W} y="34" width={BLDG_W} height={GROUND_Y - 34} />
      </g>
      <g fill="var(--svg-bg)" opacity="0.7">
        {[42, 74, 106, 138].map((wy) => (
          <g key={wy}>
            {windowX.map((wx) => (
              <g key={wx}>
                <rect x={wx} y={wy} width="10" height="16" />
                <rect x={VIEW_W - wx - 10} y={wy + 12} width="10" height="14" />
              </g>
            ))}
          </g>
        ))}
      </g>

      {/* Segments */}
      {columns.map((column) => {
        const { seg, index, x, segW, cx, text, dimText, fontSize, nameLabel, direction } = column;
        const raised = isRaised(seg.kind);
        const topY = raised ? GROUND_Y - 8 : GROUND_Y;
        const slabH = raised ? 20 : 12;
        const isSelected = selectedId === seg.id;
        const level = labelLevels[index] ?? null;
        const labelY = GROUND_Y + 35 + (level ?? 0) * LABEL_STEP;

        return (
          <g key={seg.id}>
            {/* Interactive hover/selection tint */}
            {isSelected && (
              <rect
                data-export-ignore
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
            <SegmentIllustration
              kind={seg.kind}
              cx={cx}
              w={segW}
              y={topY}
              minScale={minIconScale}
            />

            {direction && (
              <text
                x={cx}
                y={GROUND_Y + 10}
                textAnchor="middle"
                fontSize="11"
                fontFamily={MONO}
                fill="var(--svg-ink)"
              >
                {DIRECTION_ARROWS[direction]}
              </text>
            )}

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
            {level !== null && level > 0 && (
              <line
                x1={cx}
                y1={GROUND_Y + 23}
                x2={cx}
                y2={labelY - fontSize + 1}
                stroke="var(--svg-muted)"
                strokeWidth="0.7"
              />
            )}
            {level !== null && (
              <text
                data-sel={isSelected ? "label" : undefined}
                data-dim-label
                x={cx}
                y={labelY}
                textAnchor="middle"
                fontSize={fontSize}
                fontFamily={MONO}
                fill={isSelected ? "var(--svg-accent)" : "var(--svg-ink)"}
                fontWeight={isSelected ? 600 : 400}
              >
                {dimText}
              </text>
            )}
            {nameLabel.lines.length > 0 && (
              <text
                data-name-label
                textAnchor="middle"
                fontSize={NAME_SIZE}
                fill="var(--svg-muted)"
                {...(nameLabel.rotated && {
                  textAnchor: "end",
                  transform: `rotate(-90 ${cx} ${nameY - NAME_SIZE})`,
                })}
              >
                {nameLabel.lines.map((line, row) => (
                  // 直排時同一個字可能出現兩次，行號才是唯一的
                  <tspan
                    key={row}
                    x={cx}
                    y={nameLabel.rotated ? nameY - NAME_SIZE : nameY + row * NAME_LINE}
                    dy={nameLabel.rotated ? NAME_SIZE * 0.35 : undefined}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            )}
            {/* 蓋住整欄的透明按鈕；放在圖形之外，圖裡的文字才不會和朗讀名稱混在一起 */}
            {onSelect && (
              <rect
                data-export-ignore
                {...(!narrow && {
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": isSelected,
                  "aria-label": d.segmentButton(index + 1, t.segments[seg.kind].name, text),
                })}
                className="svg-segment cursor-pointer"
                onClick={() => onSelect(seg.id)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  onSelect(seg.id);
                }}
                x={x + 1.5}
                y={16}
                width={Math.max(0, segW - 3)}
                height={viewH - 30 - 16}
                fill="transparent"
              />
            )}
          </g>
        );
      })}

      {showShade && (
        <g pointerEvents="none" data-shade-overlay>
          <pattern
            id={shadeId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--svg-accent)" strokeWidth="2" />
          </pattern>
          {evaluateClimate(design).shade.map(({ fromM, toM }) => (
            <g key={fromM}>
              <rect
                x={ROAD_X + fromM * pxPerMeter}
                y={96}
                width={(toM - fromM) * pxPerMeter}
                height={GROUND_Y - 8 - 96}
                fill={`url(#${shadeId})`}
                opacity="0.3"
              />
              <line
                x1={ROAD_X + fromM * pxPerMeter}
                y1={96}
                x2={ROAD_X + toM * pxPerMeter}
                y2={96}
                stroke="var(--svg-accent)"
                strokeWidth="2"
              />
            </g>
          ))}
          <text x={ROAD_X} y="26" fontSize="10" fill="var(--svg-ink)">
            {d.shadeNote}
          </text>
        </g>
      )}

      {/* Remaining unallocated ROW hatch */}
      {overflowM === 0 && usedEndX < rowEndX && (
        <rect
          x={usedEndX}
          y={GROUND_Y}
          width={rowEndX - usedEndX}
          height={12}
          fill="none"
          stroke="var(--svg-muted)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      )}

      {/* Over-allocated width beyond the ROW edge */}
      {overflowM > 0 && (
        <g pointerEvents="none">
          <pattern
            id={hatchId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--svg-warn)" strokeWidth="2.4" />
          </pattern>
          <rect
            x={rowEndX}
            y={18}
            width={usedEndX - rowEndX}
            height={GROUND_Y - 6}
            fill={`url(#${hatchId})`}
            opacity="0.32"
          />
          <text
            x={usedEndX}
            y="12"
            textAnchor="end"
            fontSize="11"
            fontWeight="600"
            fill="var(--svg-warn)"
          >
            {d.overflow(overflowM.toFixed(2))}
          </text>
        </g>
      )}

      {/* ROW boundary vertical dashed lines */}
      {[ROAD_X, rowEndX].map((edgeX) => {
        const over = overflowM > 0 && edgeX === rowEndX;
        return (
          <line
            key={edgeX}
            x1={edgeX}
            y1="12"
            x2={edgeX}
            // 超寬時這條線會穿過某一段中間，停在標註上方才不會壓到數字
            y2={GROUND_Y + (over ? 20 : 34)}
            stroke={over ? "var(--svg-warn)" : "var(--svg-muted)"}
            strokeWidth={over ? 1.8 : 1}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        );
      })}

      {/* Total ROW engineering bracket */}
      <g stroke="var(--svg-ink)" strokeWidth="1">
        <line x1={ROAD_X} y1={viewH - 18} x2={rowEndX} y2={viewH - 18} />
        <line x1={ROAD_X} y1={viewH - 22} x2={ROAD_X} y2={viewH - 14} />
        <line x1={rowEndX} y1={viewH - 22} x2={rowEndX} y2={viewH - 14} />
      </g>
      <rect x={VIEW_W / 2 - plate / 2} y={viewH - 26} width={plate} height="16" fill="var(--svg-bg)" />
      <text
        x={VIEW_W / 2}
        y={viewH - 14}
        textAnchor="middle"
        fontSize="11"
        fontFamily={MONO}
        fill="var(--svg-ink)"
      >
        {total}
      </text>
    </svg>
  );
}
