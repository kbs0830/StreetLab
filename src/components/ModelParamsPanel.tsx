"use client";

import { useT } from "@/i18n/context";
import { DEFAULT_MODEL_PARAMS, hasCustomParams, type ModelParams } from "@/domain/model-params";

interface ModelParamsPanelProps {
  params: ModelParams;
  onChange: (params: ModelParams) => void;
}

interface ParamField {
  key: Exclude<keyof ModelParams, "peakPedFlowPph">;
  min: number;
  max: number;
  step: number;
}

const FIELDS: readonly ParamField[] = [
  {
    key: "carOccupancy",
    min: 1,
    max: 2.5,
    step: 0.1,
  },
  {
    key: "busesPerHour",
    min: 4,
    max: 180,
    step: 4,
  },
  {
    key: "busLoad",
    min: 10,
    max: 90,
    step: 5,
  },
  {
    key: "busStopLossPct",
    min: 0,
    max: 50,
    step: 5,
  },
  {
    key: "peakHourFactor",
    min: 0.5,
    max: 1,
    step: 0.05,
  },
  {
    key: "shyDistanceM",
    min: 0,
    max: 0.6,
    step: 0.05,
  },
];

export function ModelParamsPanel({ params, onChange }: ModelParamsPanelProps) {
  const t = useT().params;
  const custom = hasCustomParams(params);
  return (
    <details className="border-t border-(--border) pt-4 text-xs">
      <summary className="min-h-6 cursor-pointer font-medium">
        {t.summary}
        {custom && <span className="ml-2 font-normal text-(--warn)">{t.changed}</span>}
      </summary>
      <p className="mt-2 text-(--muted)">
        {t.intro}
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key}>
            <label htmlFor={`param-${field.key}`} className="flex justify-between gap-2">
              <span className="text-(--muted)">{t.fields[field.key].label}</span>
              <span className="shrink-0 font-mono font-medium">
                {params[field.key]} {t.fields[field.key].unit}
              </span>
            </label>
            <input
              id={`param-${field.key}`}
              type="range"
              min={field.min}
              max={field.max}
              step={field.step}
              value={params[field.key]}
              onChange={(e) => onChange({ ...params, [field.key]: Number(e.target.value) })}
              aria-describedby={`param-${field.key}-hint`}
              className="mt-1 w-full accent-(--accent)"
            />
            <p id={`param-${field.key}-hint`} className="text-[11px] text-(--muted)">
              {t.fields[field.key].hint}
            </p>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          onChange({ ...DEFAULT_MODEL_PARAMS, peakPedFlowPph: params.peakPedFlowPph })
        }
        aria-disabled={!custom}
        className="mt-3 min-h-9 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs hover:border-(--accent) aria-disabled:opacity-35"
      >
        {t.reset}
      </button>
    </details>
  );
}
