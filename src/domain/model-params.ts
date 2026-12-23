/** 使用者可在「進階參數」調整的模型輸入；預設值與出處見 docs/MODEL.md */
export interface ModelParams {
  /** 整條街雙向尖峰行人需求，人／小時；左右兩側各分一半 */
  peakPedFlowPph: number;
  /** 尖峰小時係數：整小時流量除以它，換算成尖峰 15 分鐘的流率 */
  peakHourFactor: number;
  /** 人行空間兩邊（建築側、車道側）各扣掉的側向淨距，公尺 */
  shyDistanceM: number;
  /** 小客車平均乘載，人／車 */
  carOccupancy: number;
  /** 公車專用道每方向每小時班次 */
  busesPerHour: number;
  /** 每班公車載客數 */
  busLoad: number;
  /** 沒有公車停靠彎的那一側，最外側車道因公車路邊停靠損失的容量，百分比 */
  busStopLossPct: number;
}

export const DEFAULT_MODEL_PARAMS: ModelParams = {
  peakPedFlowPph: 600,
  peakHourFactor: 1,
  shyDistanceM: 0.3,
  carOccupancy: 1.3,
  busesPerHour: 120,
  busLoad: 50,
  busStopLossPct: 0,
};

/** 行人需求滑桿是主要操作，不算「改過進階參數」 */
export function hasCustomParams(params: ModelParams): boolean {
  return (Object.keys(DEFAULT_MODEL_PARAMS) as (keyof ModelParams)[]).some(
    (key) => key !== "peakPedFlowPph" && params[key] !== DEFAULT_MODEL_PARAMS[key],
  );
}
