"use client";

import { parseAsString, useQueryStates } from "nuqs";
import { useMemo, type ReactNode } from "react";
import { analyzeTurn, vehiclePathRadiusM } from "@/domain/junction/analysis";
import {
  crossingAt,
  deriveApproach,
  makeCorner,
  turningOffsetM,
  type Approach,
} from "@/domain/junction/geometry";
import {
  CURB_RADII_M,
  encodeJunctionQuery,
  EXTENSION_RANGE,
  JUNCTION_PARAM_KEYS,
  LPI_RANGE,
  parseJunctionQuery,
  SETBACK_RANGE,
  VEHICLE_IDS,
  type JunctionParamKey,
  type JunctionSettings,
} from "@/domain/junction/params";
import { SPEED_FIT_MIN_RADIUS_M, turningSpeedKmh } from "@/domain/junction/speed";
import { DESIGN_VEHICLES } from "@/domain/junction/vehicle";
import { ADULT_WALK_SPEED_MPS, SENIOR_WALK_SPEED_MPS } from "@/domain/metrics";
import type { StreetDesign } from "@/domain/types";
import { JunctionPlanSvg } from "./JunctionPlanSvg";

export const JUNCTION_SVG_ID = "streetlab-junction-svg";

const parsers = Object.fromEntries(
  JUNCTION_PARAM_KEYS.map((key) => [key, parseAsString]),
) as Record<JunctionParamKey, typeof parseAsString>;

const card = "rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5 space-y-3";
const m = (value: number) => `${value.toFixed(1)} m`;
const seconds = (distanceM: number, speed: number) => `${(distanceM / speed).toFixed(1)} 秒`;
const speedText = (radiusM: number) =>
  `${turningSpeedKmh(radiusM).toFixed(0)} km/h${radiusM < SPEED_FIT_MIN_RADIUS_M ? "（外插）" : ""}`;

export function JunctionView({ design }: { design: StreetDesign }) {
  const [query, setQuery] = useQueryStates(parsers, { history: "replace", shallow: true });
  const settings = parseJunctionQuery(query);
  const update = (patch: Partial<JunctionSettings>) =>
    void setQuery(encodeJunctionQuery({ ...settings, ...patch }));
  const approach = useMemo(() => deriveApproach(design), [design]);

  if (!approach) {
    return (
      <p className={card}>這個斷面沒有任何車行或路側空間，推不出路口。請先在斷面設計加入車道。</p>
    );
  }
  return (
    <JunctionContent design={design} approach={approach} settings={settings} update={update} />
  );
}

function JunctionContent({
  design,
  approach,
  settings,
  update,
}: {
  design: StreetDesign;
  approach: Approach;
  settings: JunctionSettings;
  update: (patch: Partial<JunctionSettings>) => void;
}) {
  const { radiusM, setbackM, extensionM, shape, vehicle, lpiS, showBlindSpot } = settings;
  const spec = DESIGN_VEHICLES[vehicle];
  const offset = turningOffsetM(approach, vehicle);

  const corner = useMemo(
    () => makeCorner(approach, { radiusM, setbackM, extensionM }),
    [approach, radiusM, setbackM, extensionM],
  );
  const crossing = crossingAt(approach, corner);
  const turn = useMemo(
    () => (offset === null ? null : analyzeTurn(approach, corner, offset, spec)),
    [approach, corner, offset, spec],
  );
  // 同一組條件下，只換行穿線退縮距離
  const setbackRows = useMemo(() => {
    const values = [...new Set([0, 3, 5, setbackM])].toSorted((a, b) => a - b);
    return values.map((value) => {
      const c = makeCorner(approach, { radiusM, setbackM: value, extensionM });
      return {
        setbackM: value,
        crossing: crossingAt(approach, c),
        turn: offset === null ? null : analyzeTurn(approach, c, offset, spec),
      };
    });
  }, [approach, radiusM, setbackM, extensionM, offset, spec]);

  const carOffset = turningOffsetM(approach, "car");
  const radiusRows = CURB_RADII_M.map((value) => {
    const c = makeCorner(approach, { radiusM: value, setbackM, extensionM });
    return {
      radiusM: value,
      longestM: crossingAt(approach, c).longestM,
      pathRadiusM:
        carOffset === null
          ? null
          : vehiclePathRadiusM(c, carOffset, DESIGN_VEHICLES.car).radiusM,
    };
  });
  const widest = radiusRows.at(-1)!.longestM;

  const longest = crossing.longestM;
  const twoStage = crossing.stagesM.length > 1;
  const extensionNote =
    extensionM === 0
      ? "未外推"
      : `左側外推 ${corner.leftExtM} m、右側外推 ${corner.rightExtM} m`;
  const shapeZh = shape === "t" ? "T 字路口" : "十字路口";

  const title = `${design.name}：${shapeZh}，R ${radiusM} m、行穿線退縮 ${setbackM} m、${spec.zh}右轉`;
  const label = `路口平面圖。${title}。行穿線最長連續穿越 ${m(longest)}${
    turn
      ? `，右轉掃掠範圍與出口行穿線重疊 ${turn.crosswalkAreaM2.toFixed(1)} 平方公尺，壓到人行道 ${turn.curbAreaM2.toFixed(1)} 平方公尺`
      : ""
  }。詳細數字見下方表格。`;
  const svgProps = { approach, corner, crossing, turn, spec, settings, label, title };

  // 行穿線上車輛掃過的範圍，對照行人早開後走到哪裡
  const span = turn?.crosswalkSpanM;
  const walkState = (walkedM: number) =>
    !span
      ? "—"
      : walkedM < span.from
        ? "還沒走到車輛掃掠範圍"
        : walkedM <= span.to
          ? "已在車輛掃掠範圍內"
          : "已走過車輛掃掠範圍";

  const stats: { term: string; value: string; note?: string }[] = [
    {
      term: "行穿線最長連續穿越",
      value: m(longest),
      note: twoStage ? `分段 ${crossing.stagesM.map(m).join("＋")}` : "沒有可停留的庇護島",
    },
    {
      term: "清道時間（一般／高齡）",
      value: `${seconds(longest, ADULT_WALK_SPEED_MPS)}／${seconds(longest, SENIOR_WALK_SPEED_MPS)}`,
    },
    ...(turn
      ? [
          {
            term: "轉彎速率估計",
            value: speedText(turn.pathRadiusM),
            note: `路徑半徑 ${m(turn.pathRadiusM)}（緣石半徑 ${radiusM} m）${turn.limitedByVehicle ? "，已達車輛最小轉向半徑" : ""}`,
          },
          {
            term: "內輪差（本次右轉最大值）",
            value: m(turn.offTrackingM),
          },
          {
            term: "掃掠與出口行穿線重疊",
            value: `${turn.crosswalkAreaM2.toFixed(1)} m²`,
            note: turn.arrival
              ? `車頭到行穿線時車身已轉 ${turn.arrival.turnedDeg.toFixed(0)} 度`
              : undefined,
          },
          {
            term: "掃掠壓到人行道",
            value: `${turn.curbAreaM2.toFixed(1)} m²`,
            note: turn.curbAreaM2 > 0 ? "這個車種照此路徑轉不過去，實際會借用其他車道" : undefined,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <p className="text-xs leading-relaxed text-(--muted)">
        由目前斷面推導：橫交道路採用同一個斷面，靠右行駛，畫面下方的路段往上進入路口，右轉車繞右下角轉出。緣石線定在兩側行人空間的內緣，行穿線寬
        3 m。本頁是靜態幾何示意，不是號誌時制或細部設計。
      </p>

      <section aria-label="路口條件" className={`${card} grid gap-4 space-y-0 sm:grid-cols-2`}>
        <Choices
          legend="轉角半徑"
          name="jr"
          value={radiusM}
          options={CURB_RADII_M.map((value) => [value, `${value} m`])}
          onChange={(value) => update({ radiusM: value })}
        />
        <Choices
          legend="轉彎車種"
          name="jv"
          value={vehicle}
          options={VEHICLE_IDS.map((value) => [
            value,
            { car: "小客車", bus: "市區公車", truck: "大貨車" }[value],
          ])}
          onChange={(value) => update({ vehicle: value })}
        />
        <Slider
          label="行穿線退縮"
          unit="m"
          range={SETBACK_RANGE}
          value={setbackM}
          note="由橫交道路緣石線起算；設置規則第 185 條以 3–5 m 為原則"
          onChange={(value) => update({ setbackM: value })}
        />
        <Slider
          label="路口人行道外推"
          unit="m"
          range={EXTENSION_RANGE}
          value={extensionM}
          note={`只占用緣石邊的停車帶、停靠彎與設施帶。${extensionNote}`}
          onChange={(value) => update({ extensionM: value })}
        />
        <Slider
          label="行人早開（LPI）"
          unit="秒"
          range={LPI_RANGE}
          value={lpiS}
          note="行人比同向車輛先起步的秒數"
          onChange={(value) => update({ lpiS: value })}
        />
        <div className="space-y-2">
          <Choices
            legend="路口形狀"
            name="jt"
            value={shape}
            options={[
              ["cross", "十字"],
              ["t", "T 字"],
            ]}
            onChange={(value) => update({ shape: value })}
          />
          <label className="flex min-h-8 items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={showBlindSpot}
              onChange={(e) => update({ showBlindSpot: e.target.checked })}
              className="size-5 accent-(--accent)"
            />
            顯示視線死角示意（模型假設（未查證），非量測視野）
          </label>
        </div>
      </section>

      <section aria-label="路口平面圖" className={card}>
        <div className="rounded-sm border border-(--border) bg-(--bg) p-2">
          {/* 匯出一律用全路口版；手機另外顯示右轉角放大版 */}
          <JunctionPlanSvg
            {...svgProps}
            layout="full"
            svgId={JUNCTION_SVG_ID}
            className="mx-auto max-w-3xl max-md:hidden"
          />
          <JunctionPlanSvg {...svgProps} layout="corner" className="md:hidden" />
        </div>
        {offset === null && (
          <p className="text-xs text-(--muted)">
            這個斷面沒有往路口方向的車道，因此不畫右轉軌跡。
          </p>
        )}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.term} className="rounded-sm border border-(--border) bg-(--bg) p-3">
              <dt className="text-[11px] text-(--muted)">{stat.term}</dt>
              <dd className="mt-1 font-mono text-base font-medium">{stat.value}</dd>
              {stat.note && <dd className="text-[11px] text-(--muted)">{stat.note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      <Table
        title="轉角半徑比較（小客車）"
        head={["緣石半徑", "最長穿越", "比 12 m 少", "一般／高齡秒數", "轉彎速率估計"]}
        rows={radiusRows.map((row) => ({
          key: row.radiusM,
          current: row.radiusM === radiusM,
          cells: [
            `${row.radiusM} m`,
            m(row.longestM),
            `${m(widest - row.longestM)}／${seconds(widest - row.longestM, SENIOR_WALK_SPEED_MPS)}`,
            `${seconds(row.longestM, ADULT_WALK_SPEED_MPS)}／${seconds(row.longestM, SENIOR_WALK_SPEED_MPS)}`,
            row.pathRadiusM === null ? "—" : speedText(row.pathRadiusM),
          ],
        }))}
        note="「比 12 m 少」的秒數以高齡步速計。速率公式是次級來源（NCHRP Report 672 簡化式，轉引自 Oregon DOT）；路徑半徑取緣石半徑加上車道中心到緣石的距離，是模型假設（未查證）。"
      />

      <Table
        title={`行穿線退縮比較（${spec.zh}，R ${radiusM} m）`}
        head={["退縮", "最長穿越", "與行穿線重疊", "壓到人行道", "到行穿線時已轉"]}
        rows={setbackRows.map((row) => ({
          key: row.setbackM,
          current: row.setbackM === setbackM,
          cells: [
            `${row.setbackM} m`,
            m(row.crossing.longestM),
            row.turn ? `${row.turn.crosswalkAreaM2.toFixed(1)} m²` : "—",
            row.turn ? `${row.turn.curbAreaM2.toFixed(1)} m²` : "—",
            row.turn?.arrival ? `${row.turn.arrival.turnedDeg.toFixed(0)} 度` : "—",
          ],
        }))}
        note="重疊面積不一定隨退縮減少；車身轉得越正，駕駛越是正面看向行穿線，這一點是幾何推論，不是視野量測。"
      />

      <Table
        title={`行人早開 ${lpiS} 秒：轉彎車起步時行人走到哪裡`}
        head={["行人", "步速", "已走距離", "相對於右轉車"]}
        rows={[
          ["一般", ADULT_WALK_SPEED_MPS] as const,
          ["高齡", SENIOR_WALK_SPEED_MPS] as const,
        ].map(([name, speed]) => ({
          key: name,
          cells: [name, `${speed.toFixed(1)} m/s`, m(lpiS * speed), walkState(lpiS * speed)],
        }))}
        note={`${
          span
            ? `右轉車掃過出口行穿線上距起步緣石 ${m(span.from)} 到 ${m(span.to)} 的範圍。`
            : ""
        }行人由右轉角起步。這是示意，不是號誌時制設計；時制屬於姐妹專案 SignalForge。`}
      />

      <Table
        title="清道時間（行人閃光時間）"
        head={["穿越段", "長度", "一般 1.0 m/s", "高齡 0.8 m/s"]}
        rows={[
          ...crossing.stagesM.map((distance, i) => ({
            key: `s${i}`,
            cells: [
              twoStage ? `第 ${i + 1} 段` : "全段",
              m(distance),
              seconds(distance, ADULT_WALK_SPEED_MPS),
              seconds(distance, SENIOR_WALK_SPEED_MPS),
            ],
          })),
          ...(twoStage
            ? [
                {
                  key: "whole",
                  cells: [
                    "一次走完（含庇護島）",
                    m(crossing.totalM),
                    seconds(crossing.totalM, ADULT_WALK_SPEED_MPS),
                    seconds(crossing.totalM, SENIOR_WALK_SPEED_MPS),
                  ],
                },
              ]
            : []),
        ]}
        note={`${
          twoStage
            ? "有庇護島時，設置規則第 231 條取路緣到庇護島較寬的一段計算；行人分段穿越。"
            : "沒有庇護島，以全寬計算。"
        }1.0 m/s 是該條的一般值；0.8 m/s 條文用於學童眾多地點，用於高齡者是模型假設（未查證）。`}
      />

      <p className="text-xs leading-relaxed text-(--muted)">
        車輛尺寸取自《市區道路及附屬工程設計規範》表 1.1。掃掠軌跡是單體車運動學模型，不含輪胎滑移、駕駛修正與借道；公式、限制與出處見{" "}
        <a
          href="https://github.com/kbs0830/StreetLab/blob/main/docs/MODEL.md"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-(--accent)"
        >
          docs/MODEL.md
        </a>
        。
      </p>
    </div>
  );
}

function Choices<T extends string | number>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs text-(--muted)">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label
            key={option}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs has-checked:border-(--accent) has-checked:bg-(--accent-lt)"
          >
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
              className="accent-(--accent)"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider({
  label,
  unit,
  range,
  value,
  note,
  onChange,
}: {
  label: string;
  unit: string;
  range: { min: number; max: number; step: number };
  value: number;
  note: ReactNode;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs">
        <span className="flex justify-between gap-2">
          <span className="text-(--muted)">{label}</span>
          <span className="font-mono">
            {value} {unit}
          </span>
        </span>
        <input
          type="range"
          aria-label={label}
          aria-valuetext={`${value} ${unit === "m" ? "公尺" : unit}`}
          {...range}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-8 w-full accent-(--accent)"
        />
      </label>
      <p className="text-[11px] text-(--muted)">{note}</p>
    </div>
  );
}

function Table({
  title,
  head,
  rows,
  note,
}: {
  title: string;
  head: string[];
  rows: { key: string | number; current?: boolean; cells: string[] }[];
  note: string;
}) {
  return (
    <section aria-label={title} className={card}>
      <h2 className="text-sm font-medium">{title}</h2>
      {/* 窄螢幕由表格自己左右捲，鍵盤也要捲得到 */}
      <div
        className="overflow-x-auto rounded-sm border border-(--border) bg-(--bg)"
        tabIndex={0}
        role="group"
        aria-label={`${title}表格`}
      >
        <table className="w-full min-w-max text-left text-xs">
          <thead className="text-(--muted)">
            <tr>
              {head.map((cell) => (
                <th key={cell} scope="col" className="px-2.5 py-2 font-medium">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                aria-current={row.current ? "true" : undefined}
                className={`border-t border-(--border) ${row.current ? "bg-(--accent-lt)" : ""}`}
              >
                {row.cells.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="px-2.5 py-2 font-medium">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="px-2.5 py-2 font-mono">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] leading-relaxed text-(--muted)">{note}</p>
    </section>
  );
}
