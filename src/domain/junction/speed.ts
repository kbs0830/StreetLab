const FOOT_M = 0.3048;
const MPH_KMH = 1.609344;

/** 迴歸式引用的表格由半徑 25 ft 起，更小的半徑是外插 */
export const SPEED_FIT_MIN_RADIUS_M = 25 * FOOT_M;

/**
 * 轉彎速率，公里／小時。NCHRP Report 672 的簡化式 V = 3.4415 R^0.3861
 * （V 英里／時、R 英尺、超高 +2%），轉引自 Oregon DOT Highway Design Manual 附錄 P。
 */
export function turningSpeedKmh(pathRadiusM: number): number {
  return 3.4415 * (pathRadiusM / FOOT_M) ** 0.3861 * MPH_KMH;
}
