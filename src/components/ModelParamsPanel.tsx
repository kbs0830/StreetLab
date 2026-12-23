"use client";

import { DEFAULT_MODEL_PARAMS, hasCustomParams, type ModelParams } from "@/domain/model-params";

interface ModelParamsPanelProps {
  params: ModelParams;
  onChange: (params: ModelParams) => void;
}

interface ParamField {
  key: Exclude<keyof ModelParams, "peakPedFlowPph">;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  hint: string;
}

const FIELDS: readonly ParamField[] = [
  {
    key: "carOccupancy",
    label: "小客車平均乘載",
    unit: "人／車",
    min: 1,
    max: 2.5,
    step: 0.1,
    hint: "交通部 113 年調查的平日平均是 1.7；預設 1.3 為模型假設",
  },
  {
    key: "busesPerHour",
    label: "公車每方向班次",
    unit: "班／時",
    min: 4,
    max: 180,
    step: 4,
    hint: "預設 120 是高班次情境，一般路線遠低於此",
  },
  {
    key: "busLoad",
    label: "公車每班載客",
    unit: "人",
    min: 10,
    max: 90,
    step: 5,
    hint: "模型假設",
  },
  {
    key: "busStopLossPct",
    label: "公車路邊停靠的車道容量損失",
    unit: "%",
    min: 0,
    max: 50,
    step: 5,
    hint: "套用在沒有公車停靠彎那一側的最外側車道；預設 0（模型假設）",
  },
  {
    key: "peakHourFactor",
    label: "行人尖峰小時係數（PHF）",
    unit: "",
    min: 0.5,
    max: 1,
    step: 0.05,
    hint: "越小代表人潮越集中在 15 分鐘內，只影響行人服務水準",
  },
  {
    key: "shyDistanceM",
    label: "人行道側向淨距（每邊）",
    unit: "m",
    min: 0,
    max: 0.6,
    step: 0.05,
    hint: "行人與建築、路緣保持的距離（模型假設）",
  },
];

export function ModelParamsPanel({ params, onChange }: ModelParamsPanelProps) {
  const custom = hasCustomParams(params);
  return (
    <details className="border-t border-(--border) pt-4 text-xs">
      <summary className="min-h-6 cursor-pointer font-medium">
        進階參數（敏感度分析）
        {custom && <span className="ml-2 font-normal text-(--warn)">已調整</span>}
      </summary>
      <p className="mt-2 text-(--muted)">
        只影響這次瀏覽的試算，不會寫進分享連結；前後對照的兩邊使用同一組參數。
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key}>
            <label htmlFor={`param-${field.key}`} className="flex justify-between gap-2">
              <span className="text-(--muted)">{field.label}</span>
              <span className="shrink-0 font-mono font-medium">
                {params[field.key]} {field.unit}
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
              {field.hint}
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
        恢復預設參數
      </button>
    </details>
  );
}
