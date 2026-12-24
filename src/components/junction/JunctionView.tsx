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
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";
import type { Dict } from "@/i18n/zh";
import { JunctionPlanSvg } from "./JunctionPlanSvg";

const parsers = Object.fromEntries(
  JUNCTION_PARAM_KEYS.map((key) => [key, parseAsString]),
) as Record<JunctionParamKey, typeof parseAsString>;

const card = "rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5 space-y-3";
const m = (value: number) => `${value.toFixed(1)} m`;
const seconds = (t: Dict, distanceM: number, speed: number) =>
  t.junction.seconds((distanceM / speed).toFixed(1));
const speedText = (t: Dict, radiusM: number) =>
  `${turningSpeedKmh(radiusM).toFixed(0)} km/h${radiusM < SPEED_FIT_MIN_RADIUS_M ? t.junction.extrapolated : ""}`;

export function JunctionView({ design, svgId }: { design: StreetDesign; svgId: string }) {
  const [query, setQuery] = useQueryStates(parsers, { history: "replace", shallow: true });
  const settings = parseJunctionQuery(query);
  const update = (patch: Partial<JunctionSettings>) =>
    void setQuery(encodeJunctionQuery({ ...settings, ...patch }));
  const approach = useMemo(() => deriveApproach(design), [design]);
  const j = useT().junction;

  if (!approach) {
    return (
      <p className={card}>{j.noRoad}</p>
    );
  }
  return (
    <JunctionContent svgId={svgId} design={design} approach={approach} settings={settings} update={update} />
  );
}

function JunctionContent({
  design,
  approach,
  settings,
  update,
  svgId,
}: {
  svgId: string;
  design: StreetDesign;
  approach: Approach;
  settings: JunctionSettings;
  update: (patch: Partial<JunctionSettings>) => void;
}) {
  const { radiusM, setbackM, extensionM, shape, vehicle, lpiS, showBlindSpot } = settings;
  const spec = DESIGN_VEHICLES[vehicle];
  const t = useT();
  const j = t.junction;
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
    extensionM === 0 ? j.noExtension : j.extension(corner.leftExtM, corner.rightExtM);

  const title = j.title(
    displayName(t, design.name),
    j.shapes[shape],
    radiusM,
    setbackM,
    j.vehicleSpecs[vehicle],
  );
  const label = j.planLabel(
    title,
    m(longest),
    turn
      ? { crosswalk: turn.crosswalkAreaM2.toFixed(1), curb: turn.curbAreaM2.toFixed(1) }
      : null,
  );
  const svgProps = { approach, corner, crossing, turn, spec, settings, label, title };

  // 行穿線上車輛掃過的範圍，對照行人早開後走到哪裡
  const span = turn?.crosswalkSpanM;
  const walkState = (walkedM: number) =>
    !span
      ? "—"
      : walkedM < span.from
        ? j.walk.before
        : walkedM <= span.to
          ? j.walk.inside
          : j.walk.past;

  const stats: { term: string; value: string; note?: string | undefined }[] = [
    {
      term: j.longest,
      value: m(longest),
      note: twoStage ? j.stages(crossing.stagesM.map(m).join(j.stageJoin)) : j.noIsland,
    },
    {
      term: j.clearance,
      value: j.pair(
        seconds(t, longest, ADULT_WALK_SPEED_MPS),
        seconds(t, longest, SENIOR_WALK_SPEED_MPS),
      ),
    },
    ...(turn
      ? [
          {
            term: j.turnSpeed,
            value: speedText(t, turn.pathRadiusM),
            note: j.pathNote(m(turn.pathRadiusM), radiusM, turn.limitedByVehicle),
          },
          { term: j.offTracking, value: m(turn.offTrackingM) },
          {
            term: j.sweepCrosswalk,
            value: `${turn.crosswalkAreaM2.toFixed(1)} m²`,
            note: turn.arrival ? j.turnedNote(turn.arrival.turnedDeg.toFixed(0)) : undefined,
          },
          {
            term: j.sweepCurb,
            value: `${turn.curbAreaM2.toFixed(1)} m²`,
            note: turn.curbAreaM2 > 0 ? j.curbNote : undefined,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <p className="text-xs leading-relaxed text-(--muted)">{j.intro}</p>

      <section aria-label={j.conditions} className={`${card} grid gap-4 space-y-0 sm:grid-cols-2`}>
        <Choices
          legend={j.radius}
          name="jr"
          value={radiusM}
          options={CURB_RADII_M.map((value) => [value, `${value} m`])}
          onChange={(value) => update({ radiusM: value })}
        />
        <Choices
          legend={j.vehicle}
          name="jv"
          value={vehicle}
          options={VEHICLE_IDS.map((value) => [value, j.vehicles[value]])}
          onChange={(value) => update({ vehicle: value })}
        />
        <Slider
          label={j.setback}
          unit="m"
          range={SETBACK_RANGE}
          value={setbackM}
          note={j.setbackNote}
          onChange={(value) => update({ setbackM: value })}
        />
        <Slider
          label={j.extensionLabel}
          unit="m"
          range={EXTENSION_RANGE}
          value={extensionM}
          note={j.extensionHelp(extensionNote)}
          onChange={(value) => update({ extensionM: value })}
        />
        <Slider
          label={j.lpi}
          unit={j.secondsUnit}
          range={LPI_RANGE}
          value={lpiS}
          note={j.lpiHelp}
          onChange={(value) => update({ lpiS: value })}
        />
        <div className="space-y-2">
          <Choices
            legend={j.shape}
            name="jt"
            value={shape}
            options={[
              ["cross", j.shapeOptions.cross],
              ["t", j.shapeOptions.t],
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
            {j.blindSpot}
          </label>
        </div>
      </section>

      <section aria-label={j.planRegion} className={card}>
        <div className="rounded-sm border border-(--border) bg-(--bg) p-2">
          {/* 匯出一律用全路口版；手機另外顯示右轉角放大版 */}
          <JunctionPlanSvg
            {...svgProps}
            layout="full"
            svgId={svgId}
            className="mx-auto max-w-3xl max-md:hidden"
          />
          <JunctionPlanSvg {...svgProps} layout="corner" className="md:hidden" />
        </div>
        {offset === null && <p className="text-xs text-(--muted)">{j.noTurn}</p>}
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
        title={j.radiusTable}
        head={j.radiusHead}
        rows={radiusRows.map((row) => ({
          key: row.radiusM,
          current: row.radiusM === radiusM,
          cells: [
            `${row.radiusM} m`,
            m(row.longestM),
            j.pair(
              m(widest - row.longestM),
              seconds(t, widest - row.longestM, SENIOR_WALK_SPEED_MPS),
            ),
            j.pair(
              seconds(t, row.longestM, ADULT_WALK_SPEED_MPS),
              seconds(t, row.longestM, SENIOR_WALK_SPEED_MPS),
            ),
            row.pathRadiusM === null ? "—" : speedText(t, row.pathRadiusM),
          ],
        }))}
        note={j.radiusNote}
      />

      <Table
        title={j.setbackTable(j.vehicleSpecs[vehicle], radiusM)}
        head={j.setbackHead}
        rows={setbackRows.map((row) => ({
          key: row.setbackM,
          current: row.setbackM === setbackM,
          cells: [
            `${row.setbackM} m`,
            m(row.crossing.longestM),
            row.turn ? `${row.turn.crosswalkAreaM2.toFixed(1)} m²` : "—",
            row.turn ? `${row.turn.curbAreaM2.toFixed(1)} m²` : "—",
            row.turn?.arrival ? j.degrees(row.turn.arrival.turnedDeg.toFixed(0)) : "—",
          ],
        }))}
        note={j.setbackTableNote}
      />

      <Table
        title={j.lpiTable(lpiS)}
        head={j.lpiHead}
        rows={[
          [j.adult, ADULT_WALK_SPEED_MPS] as const,
          [j.senior, SENIOR_WALK_SPEED_MPS] as const,
        ].map(([name, speed]) => ({
          key: name,
          cells: [name, `${speed.toFixed(1)} m/s`, m(lpiS * speed), walkState(lpiS * speed)],
        }))}
        note={j.lpiNote(span ? { from: m(span.from), to: m(span.to) } : null)}
      />

      <Table
        title={j.clearTable}
        head={j.clearHead}
        rows={[
          ...crossing.stagesM.map((distance, i) => ({
            key: `s${i}`,
            cells: [
              twoStage ? j.stage(i + 1) : j.wholeStage,
              m(distance),
              seconds(t, distance, ADULT_WALK_SPEED_MPS),
              seconds(t, distance, SENIOR_WALK_SPEED_MPS),
            ],
          })),
          ...(twoStage
            ? [
                {
                  key: "whole",
                  cells: [
                    j.oneGo,
                    m(crossing.totalM),
                    seconds(t, crossing.totalM, ADULT_WALK_SPEED_MPS),
                    seconds(t, crossing.totalM, SENIOR_WALK_SPEED_MPS),
                  ],
                },
              ]
            : []),
        ]}
        note={j.clearNote(twoStage)}
      />

      <p className="text-xs leading-relaxed text-(--muted)">
        {j.footnote}{" "}
        <a
          href="https://github.com/kbs0830/StreetLab/blob/main/docs/MODEL.md"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-(--accent)"
        >
          docs/MODEL.md
        </a>
        {j.period}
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
  const spoken = useT().junction.metresSpoken;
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
          aria-valuetext={unit === "m" ? spoken(value) : `${value} ${unit}`}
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
  const tableLabel = useT().junction.tableRegion;
  return (
    <section aria-label={title} className={card}>
      <h2 className="text-sm font-medium">{title}</h2>
      {/* 窄螢幕由表格自己左右捲，鍵盤也要捲得到 */}
      <div
        className="overflow-x-auto rounded-sm border border-(--border) bg-(--bg)"
        tabIndex={0}
        role="group"
        aria-label={tableLabel(title)}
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
