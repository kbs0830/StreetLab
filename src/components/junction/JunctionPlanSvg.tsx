"use client";

import { useT } from "@/i18n/context";
import { useId } from "react";
import { DIRECTION_ARROWS } from "@/domain/direction";
import type { TurnResult } from "@/domain/junction/analysis";
import {
  CROSSWALK_WIDTH_M,
  curbInsetM,
  type Approach,
  type Corner,
  type Crossing,
} from "@/domain/junction/geometry";
import type { JunctionSettings } from "@/domain/junction/params";
import { bodyCorners, bodyPoint, type Point, type VehicleSpec } from "@/domain/junction/vehicle";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { SegmentKind } from "@/domain/types";

interface JunctionPlanSvgProps {
  approach: Approach;
  corner: Corner;
  crossing: Crossing;
  turn: TurnResult | null;
  spec: VehicleSpec;
  settings: JunctionSettings;
  label: string;
  title: string;
  /** full：整個路口（匯出用）；corner：手機上只看右轉角 */
  layout: "full" | "corner";
  svgId?: string;
  className?: string;
}

/** 每公尺的畫布單位 */
const K = 16;
const LEG_M = 18;
const FONT = "system-ui, -apple-system, sans-serif";

const LANE_FILL: Partial<Record<SegmentKind, string>> = {
  "marked-sidewalk": "var(--svg-marked)",
  sidewalk: "var(--svg-sidewalk)",
  arcade: "var(--svg-arcade)",
  buffer: "var(--svg-green)",
  "refuge-island": "var(--svg-green)",
  "bike-lane-protected": "var(--svg-bike)",
  "bike-lane-painted": "var(--svg-bike)",
  "bus-lane": "var(--svg-bus)",
  "bus-bay": "var(--svg-bus)",
  "lrt-lane": "var(--svg-lrt)",
  "curb-zone": "var(--svg-curb)",
};

const CROSS_ARROWS = { up: "→", down: "←", bi: "↔" } as const;

function range(from: number, to: number, step = 0.25): number[] {
  const count = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
}

/** 估計寬度超過畫布時壓縮字距，避免較長的語言被切掉 */
function squeeze(value: string, fontSize: number, room: number) {
  const em = [...value].reduce((sum, c) => sum + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.55), 0);
  return em * fontSize > room ? { textLength: room, lengthAdjust: "spacingAndGlyphs" as const } : {};
}

export function JunctionPlanSvg({
  approach,
  corner,
  crossing,
  turn,
  spec,
  settings,
  label,
  title,
  layout,
  svgId,
  className = "",
}: JunctionPlanSvgProps) {
  const text = useT().junction.plan;
  const id = useId();
  const W = approach.widthM;
  const { leftExtM: eL, rightExtM: eR, radiusM: R, setbackM: s } = corner;
  const isT = settings.shape === "t";
  const full = layout === "full";
  const far = s + CROSSWALK_WIDTH_M;

  const view = full
    ? { x0: -LEG_M, x1: W + LEG_M, y0: -LEG_M, y1: W + (isT ? 6 : LEG_M) }
    : { x0: W - 11, x1: W + 11, y0: -13, y1: 10 };
  // 上下各留文字列
  const headM = full ? 2.5 : 0;
  const footM = 2;
  const width = (view.x1 - view.x0) * K;
  const height = (view.y1 - view.y0 + headM + footM) * K;
  const X = (x: number) => (x - view.x0) * K;
  const Y = (y: number) => (view.y1 - y + headM) * K;
  const xy = (x: number, y: number) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`;
  const line = (points: [number, number][]) =>
    points.map(([x, y], i) => `${i ? "L" : "M"}${xy(x, y)}`).join("");
  /** 右轉角座標 (u, v) → 平面座標 */
  const plan = ({ u, v }: Point): [number, number] => [W - u, v];
  const polygon = (points: Point[]) => `${line(points.map(plan))}Z`;

  const inset = (own: number, cross: number, t: number) => curbInsetM(corner, own, cross, t);

  // 四個轉角的緣石線：進入路段由遠到近（含圓弧），再沿橫交道路離開
  const corners = [
    { x: (i: number) => W - i, y: (t: number) => -t, ax: eR, cx: eR },
    { x: (i: number) => i, y: (t: number) => -t, ax: eL, cx: eR },
    ...(isT
      ? []
      : [
          { x: (i: number) => W - i, y: (t: number) => W + t, ax: eR, cx: eL },
          { x: (i: number) => i, y: (t: number) => W + t, ax: eL, cx: eL },
        ]),
  ];
  const curbLines = corners.map((c, index) => {
    const east = index % 2 === 0;
    const north = index > 1;
    const approachPart = range(-c.cx, LEG_M + W)
      .toReversed()
      .map((t): [number, number] => [c.x(inset(c.ax, c.cx, t)), c.y(t)]);
    const crossPart = range(R - c.ax, LEG_M + W).map((t): [number, number] => {
      const i = inset(c.cx, c.ax, t);
      return [east ? W + t : -t, north ? W - i : i];
    });
    return [...approachPart, ...crossPart];
  });

  // 路面：進入路段（含圓弧）與橫交道路兩塊
  const legPolygon = (north: boolean) => {
    const cross = north ? eL : eR;
    const ts = range(-cross, LEG_M + W);
    const y = (t: number) => (north ? W + t : -t);
    return `${line([
      ...ts.map((t): [number, number] => [inset(eL, cross, t), y(t)]),
      ...ts.toReversed().map((t): [number, number] => [W - inset(eR, cross, t), y(t)]),
    ])}Z`;
  };
  const crossRoad = `${line([
    ...range(view.x0, view.x1).map((x): [number, number] => {
      const t = x > W / 2 ? x - W : -x;
      const own = x > W / 2 ? eR : eL;
      return [x, t >= R - own ? inset(eR, own, t) : eR];
    }),
    [view.x1, isT ? W : W - eL],
    ...(isT
      ? []
      : range(view.x0, view.x1)
          .toReversed()
          .map((x): [number, number] => {
            const t = x > W / 2 ? x - W : -x;
            const own = x > W / 2 ? eR : eL;
            return [x, t >= R - own ? W - inset(eL, own, t) : W - eL];
          })),
    [view.x0, isT ? W : W - eL],
  ])}Z`;
  const roadway = [legPolygon(false), crossRoad, ...(isT ? [] : [legPolygon(true)])];

  const rect = (x0: number, x1: number, y0: number, y1: number) => ({
    x: X(x0),
    y: Y(y1),
    width: Math.max(0, (x1 - x0) * K),
    height: Math.max(0, (y1 - y0) * K),
  });

  // 行穿線兩端落在各自位置的緣石上
  const mid = s + CROSSWALK_WIDTH_M / 2;
  const south = { from: inset(eL, eR, mid), to: W - inset(eR, eR, mid) };
  const east = { from: inset(eR, eR, mid), to: isT ? W : W - inset(eL, eR, mid) };
  const stripes = (from: number, to: number) =>
    range(0, Math.max(0, Math.floor(to - from - 0.4)), 1).map((i) => from + i);
  const eastRect = rect(W + s, W + far, east.from, east.to);

  const swept = turn
    ? turn.poses
        .filter((_, i) => i % 3 === 0)
        .map((pose) => polygon(bodyCorners(pose, spec)))
        .join("")
    : "";
  const innerRear = turn
    ? line(turn.poses.map((p) => plan(bodyPoint(p, 0, spec.trackM / 2))))
    : "";
  const outerFront = turn
    ? line(turn.poses.map((p) => plan(bodyPoint(p, spec.wheelbaseM, -spec.trackM / 2))))
    : "";
  const arrival = turn?.arrival?.pose;

  const walkers = [
    { speed: ADULT_WALK_SPEED_MPS, x: W + s + 0.85, name: text.adultMark },
    { speed: SENIOR_WALK_SPEED_MPS, x: W + s + 2.15, name: text.seniorMark },
  ];

  const legend = full ? text.legendFull : text.legendCorner;

  const halo = {
    paintOrder: "stroke",
    stroke: "var(--svg-bg)",
    strokeWidth: 4,
    strokeLinejoin: "round",
  } as const;

  return (
    <svg
      id={svgId}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      fontFamily={FONT}
      className={`h-auto w-full select-none ${className}`}
    >
      <rect x="0" y="0" width={width} height={height} fill="var(--svg-bg)" />
      <defs>
        <clipPath id={`${id}-map`}>
          <rect x="0" y={headM * K} width={width} height={(view.y1 - view.y0) * K} />
        </clipPath>
        <clipPath id={`${id}-road`}>
          {roadway.map((d) => (
            <path key={d} d={d} />
          ))}
        </clipPath>
        <clipPath id={`${id}-east`}>
          <rect {...eastRect} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${id}-map)`}>
        <rect x="0" y="0" width={width} height={height} fill="var(--svg-sidewalk)" />
        {roadway.map((d) => (
          <path key={d} d={d} fill="var(--svg-road)" />
        ))}

        {/* 車道配置：停止線以外的路段，裁在路面範圍內 */}
        <g clipPath={`url(#${id}-road)`}>
          {approach.lanes.map((lane) => {
            const fill = LANE_FILL[lane.kind] ?? "var(--svg-road)";
            const boxes = [
              rect(lane.fromM, lane.toM, view.y0, -(far + 0.5)),
              ...(isT ? [] : [rect(lane.fromM, lane.toM, W + far + 0.5, view.y1)]),
              // 橫交道路採同一斷面：往東看，斷面左端在北側
              rect(W + far + 0.5, view.x1, W - lane.toM, W - lane.fromM),
              rect(view.x0, -(far + 0.5), W - lane.toM, W - lane.fromM),
            ];
            return (
              <g key={lane.fromM} fill={fill} stroke="var(--svg-grid)" strokeWidth="1">
                {boxes.map((box, i) => (
                  <rect key={i} {...box} />
                ))}
              </g>
            );
          })}
          {approach.lanes.map(
            (lane) =>
              lane.direction && (
                <g key={lane.fromM} fontSize="18" fill="var(--svg-ink)" textAnchor="middle">
                  <text x={X((lane.fromM + lane.toM) / 2)} y={Y(-(far + 4))}>
                    {DIRECTION_ARROWS[lane.direction]}
                  </text>
                  <text x={X(W + far + 5)} y={Y(W - (lane.fromM + lane.toM) / 2) + 6}>
                    {CROSS_ARROWS[lane.direction]}
                  </text>
                </g>
              ),
          )}
        </g>

        {curbLines.map((points, i) => (
          <path key={i} d={line(points)} fill="none" stroke="var(--svg-ink)" strokeWidth="2" />
        ))}
        {isT && (
          <path
            d={line([
              [view.x0, W],
              [view.x1, W],
            ])}
            fill="none"
            stroke="var(--svg-ink)"
            strokeWidth="2"
          />
        )}

        {/* 枕木紋行人穿越道 */}
        <g data-crosswalk="south" fill="var(--svg-bg)" stroke="var(--svg-muted)" strokeWidth="0.8">
          {stripes(south.from, south.to).map((x) => (
            <rect key={x} {...rect(x, x + 0.4, -far, -s)} />
          ))}
        </g>
        <g data-crosswalk="east" fill="var(--svg-bg)" stroke="var(--svg-muted)" strokeWidth="0.8">
          {stripes(east.from, east.to).map((y) => (
            <rect key={y} {...rect(W + s, W + far, y, y + 0.4)} />
          ))}
        </g>

        {turn && (
          <g data-swept>
            <path d={swept} fill="var(--svg-warn)" fillOpacity="0.22" />
            <g clipPath={`url(#${id}-east)`}>
              <path d={swept} fill="var(--svg-warn)" fillOpacity="0.45" />
            </g>
            <path d={outerFront} fill="none" stroke="var(--svg-ink)" strokeWidth="1.2" />
            <path
              d={innerRear}
              fill="none"
              stroke="var(--svg-warn)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          </g>
        )}

        {arrival && (
          <g>
            <path
              d={polygon(bodyCorners(arrival, spec))}
              fill="var(--svg-bg)"
              fillOpacity="0.65"
              stroke="var(--svg-accent)"
              strokeWidth="2"
            />
            {/* 車頭 */}
            <path
              d={line(
                [-1, 0, 1].map((k) =>
                  plan(
                    bodyPoint(
                      arrival,
                      spec.wheelbaseM + spec.frontOverhangM - (k === 0 ? 0 : 0.9),
                      (k * spec.widthM) / 2,
                    ),
                  ),
                ),
              )}
              fill="none"
              stroke="var(--svg-accent)"
              strokeWidth="2"
            />
          </g>
        )}

        {arrival && settings.showBlindSpot && (
          <g data-blind fill="var(--svg-ink)" fillOpacity="0.16" stroke="var(--svg-ink)">
            {(() => {
              const front = spec.wheelbaseM + spec.frontOverhangM;
              // 左駕：駕駛在左前方；楔形朝右前角的 A 柱
              const driver = { along: front - 1.4, side: -(spec.widthM / 2 - 0.55) };
              const base = Math.atan2(spec.widthM / 2 - driver.side, 0.7);
              const wedge = [-0.09, 0.09].map((d) =>
                bodyPoint(
                  arrival,
                  driver.along + 9 * Math.cos(base + d),
                  driver.side + 9 * Math.sin(base + d),
                ),
              );
              const half = spec.widthM / 2;
              return (
                <>
                  <path
                    d={polygon([bodyPoint(arrival, driver.along, driver.side), ...wedge])}
                    strokeDasharray="4 3"
                  />
                  <path
                    d={polygon([
                      bodyPoint(arrival, front, half),
                      bodyPoint(arrival, front, half + 1.5),
                      bodyPoint(arrival, 0, half + 1.5),
                      bodyPoint(arrival, 0, half),
                    ])}
                    strokeDasharray="4 3"
                  />
                </>
              );
            })()}
          </g>
        )}

        {/* 行人早開：同時從右轉角起步走 LPI 秒後的位置 */}
        {walkers.map((walker) => {
          const walked = Math.min(settings.lpiS * walker.speed, east.to - east.from);
          return (
            <g key={walker.name}>
              <line
                x1={X(walker.x)}
                y1={Y(east.from)}
                x2={X(walker.x)}
                y2={Y(east.from + walked)}
                stroke="var(--svg-accent)"
                strokeWidth="2"
              />
              <circle
                cx={X(walker.x)}
                cy={Y(east.from + walked)}
                r="9"
                fill="var(--svg-accent)"
              />
              <text
                x={X(walker.x)}
                y={Y(east.from + walked) + 4}
                textAnchor="middle"
                fontSize="11"
                fill="var(--svg-bg)"
              >
                {walker.name}
              </text>
            </g>
          );
        })}

        {/* 穿越距離標註 */}
        <g stroke="var(--svg-ink)" strokeWidth="1.2">
          <path
            d={line([
              [south.from, -(far + 0.9)],
              [south.to, -(far + 0.9)],
            ])}
          />
          {[south.from, south.to].map((x) => (
            <path
              key={x}
              d={line([
                [x, -(far + 0.5)],
                [x, -(far + 1.3)],
              ])}
            />
          ))}
        </g>
        <g fontSize="14" fill="var(--svg-ink)" textAnchor="middle">
          <text x={X(full ? (south.from + south.to) / 2 : W - 5)} y={Y(-(far + 2.1))} {...halo}>
            {text.crossingWidth(crossing.totalM.toFixed(1))}
          </text>
          <text x={X(W + 5.5)} y={Y(-2.4)} {...halo}>
            R = {R} m
          </text>
          <text x={X(W + 5.5)} y={Y(-3.8)} {...halo}>
            {text.setback(s)}
          </text>
        </g>
      </g>

      {full && (
        <text
          x={K / 2}
          y={K * 1.6}
          fontSize="15"
          fontWeight="600"
          fill="var(--svg-ink)"
          {...squeeze(title, 15, width - K)}
        >
          {title}
        </text>
      )}
      <text
        x={K / 2}
        y={height - K * 0.6}
        fontSize={full ? 13 : 11}
        fill="var(--svg-muted)"
        {...squeeze(legend, full ? 13 : 11, width - K)}
      >
        {legend}
      </text>
    </svg>
  );
}
