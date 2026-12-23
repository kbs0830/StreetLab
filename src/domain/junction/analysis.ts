import { CROSSWALK_WIDTH_M, curbInsetM, onSidewalk, type Approach, type Corner } from "./geometry";
import {
  bodyPoint,
  followPath,
  minPathRadiusM,
  rightTurnPath,
  type Pose,
  type VehicleSpec,
} from "./vehicle";

/** 面積以格點取樣的邊長 */
const CELL_M = 0.1;

export interface TurnResult {
  poses: Pose[];
  /** 前軸中心的轉彎半徑 */
  pathRadiusM: number;
  /** 被車輛最小轉向半徑限制住 */
  limitedByVehicle: boolean;
  /** 後軸中心偏離前軸軌跡的最大距離 */
  offTrackingM: number;
  /** 掃掠範圍與右轉出口行穿線重疊的面積 */
  crosswalkAreaM2: number;
  /** 掃掠範圍越過緣石、壓到人行道的面積 */
  curbAreaM2: number;
  /** 掃掠範圍在出口行穿線上，離起步側緣石的最近與最遠距離 */
  crosswalkSpanM: { from: number; to: number } | null;
  /** 車頭碰到出口行穿線時的姿態與已轉角度 */
  arrival: { pose: Pose; turnedDeg: number } | null;
}

/**
 * 前軸路徑半徑：沿車道線貼著緣石轉時是 R + d − 外推量（d 為車道中心到原緣石線的距離），
 * 但不小於設計車種的最小轉向半徑。（模型假設）
 */
export function vehiclePathRadiusM(corner: Corner, offsetM: number, spec: VehicleSpec) {
  const geometric = corner.radiusM + offsetM - corner.rightExtM;
  const minimum = minPathRadiusM(spec);
  return { radiusM: Math.max(geometric, minimum), limitedByVehicle: geometric < minimum };
}

export function analyzeTurn(
  approach: Approach,
  corner: Corner,
  offsetM: number,
  spec: VehicleSpec,
): TurnResult {
  const { radiusM, limitedByVehicle } = vehiclePathRadiusM(corner, offsetM, spec);
  const exitNear = corner.setbackM;
  const exitFar = exitNear + CROSSWALK_WIDTH_M;
  // 直行段要長到整台車都回正並離開行穿線
  const lead = exitFar + radiusM + spec.wheelbaseM + spec.frontOverhangM + 6;
  const path = rightTurnPath(offsetM, radiusM, lead, lead);
  const poses = followPath(path, spec.wheelbaseM, CELL_M);

  const centre = offsetM - radiusM;
  let offTrackingM = 0;
  for (const { rear } of poses) {
    const du = rear.u - centre;
    const dv = rear.v - centre;
    // 後軸到前軸路徑的距離：圓弧段看半徑差，直線段看垂直距離
    const gap =
      du >= 0 && dv >= 0
        ? radiusM - Math.hypot(du, dv)
        : dv < 0
          ? offsetM - rear.u
          : offsetM - rear.v;
    offTrackingM = Math.max(offTrackingM, gap);
  }

  const front = spec.wheelbaseM + spec.frontOverhangM;
  const back = -spec.rearOverhangM;
  const half = spec.widthM / 2;
  const nAlong = Math.ceil((front - back) / CELL_M);
  const nSide = Math.ceil(spec.widthM / CELL_M);
  // 佔用格點用固定大小的陣列，拖滑桿時才跟得上
  const reach = front + spec.widthM;
  const us = poses.map((p) => p.rear.u);
  const vs = poses.map((p) => p.rear.v);
  const minU = Math.min(...us) - reach;
  const minV = Math.min(...vs) - reach;
  const cols = Math.ceil((Math.max(...us) + reach - minU) / CELL_M);
  const rows = Math.ceil((Math.max(...vs) + reach - minV) / CELL_M);
  const covered = new Uint8Array(cols * rows);
  let arrival: TurnResult["arrival"] = null;

  for (const pose of poses) {
    for (let i = 0; i <= nAlong; i += 1) {
      const along = back + ((front - back) * i) / nAlong;
      for (let j = 0; j <= nSide; j += 1) {
        const p = bodyPoint(pose, along, -half + (spec.widthM * j) / nSide);
        const col = Math.floor((p.u - minU) / CELL_M);
        const row = Math.floor((p.v - minV) / CELL_M);
        covered[row * cols + col] = 1;
      }
    }
    if (!arrival) {
      const left = bodyPoint(pose, front, -half);
      const right = bodyPoint(pose, front, half);
      if (Math.min(left.u, right.u) <= -exitNear) {
        arrival = { pose, turnedDeg: ((pose.heading - Math.PI / 2) * 180) / Math.PI };
      }
    }
  }

  let inCrosswalk = 0;
  let onCurb = 0;
  let from = Infinity;
  let to = -Infinity;
  for (let id = 0; id < covered.length; id += 1) {
    if (!covered[id]) continue;
    const u = minU + ((id % cols) + 0.5) * CELL_M;
    const v = minV + (Math.floor(id / cols) + 0.5) * CELL_M;
    if (onSidewalk(corner, u, v)) {
      onCurb += 1;
      continue;
    }
    const t = -u;
    if (t < exitNear || t > exitFar) continue;
    const near = curbInsetM(corner, corner.rightExtM, corner.rightExtM, t);
    const far = approach.widthM - curbInsetM(corner, corner.leftExtM, corner.rightExtM, t);
    if (v < near || v > far) continue;
    inCrosswalk += 1;
    from = Math.min(from, v - near);
    to = Math.max(to, v - near);
  }

  return {
    poses,
    pathRadiusM: radiusM,
    limitedByVehicle,
    offTrackingM,
    crosswalkAreaM2: inCrosswalk * CELL_M * CELL_M,
    curbAreaM2: onCurb * CELL_M * CELL_M,
    crosswalkSpanM: inCrosswalk > 0 ? { from, to } : null,
    arrival,
  };
}
