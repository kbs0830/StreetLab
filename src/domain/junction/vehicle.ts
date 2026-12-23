import type { VehicleId } from "./params";

export interface VehicleSpec {
  zh: string;
  widthM: number;
  frontOverhangM: number;
  wheelbaseM: number;
  rearOverhangM: number;
  /** 左右輪中心距 */
  trackM: number;
  /** 設計規範圖 1.1–1.3 的左前輪最小轉向半徑 */
  minOuterWheelRadiusM: number;
}

/**
 * 尺寸：《市區道路及附屬工程設計規範》表 1.1（P、BUS、SU）。
 * 小客車輪距 1.8 m 標在圖 1.1；大客車、貨車圖上沒有輪距，取全寬（模型假設）。
 */
export const DESIGN_VEHICLES: Record<VehicleId, VehicleSpec> = {
  car: {
    zh: "小客車",
    widthM: 2.1,
    frontOverhangM: 0.9,
    wheelbaseM: 3.3,
    rearOverhangM: 1.3,
    trackM: 1.8,
    minOuterWheelRadiusM: 7.5,
  },
  bus: {
    zh: "市區公車（大客車 12.2 m）",
    widthM: 2.5,
    frontOverhangM: 2.1,
    wheelbaseM: 7.6,
    rearOverhangM: 2.5,
    trackM: 2.5,
    minOuterWheelRadiusM: 13,
  },
  truck: {
    zh: "大貨車（單體，9 m）",
    widthM: 2.5,
    frontOverhangM: 1.2,
    wheelbaseM: 6,
    rearOverhangM: 1.8,
    trackM: 2.5,
    minOuterWheelRadiusM: 13,
  },
};

/** 穩態圓周的內輪差：R − √(R² − L²) */
export function steadyOffTrackingM(frontRadiusM: number, wheelbaseM: number): number {
  return frontRadiusM - Math.sqrt(frontRadiusM ** 2 - wheelbaseM ** 2);
}

/** 由左前輪最小半徑換成前軸中心的最小半徑 */
export function minPathRadiusM({ minOuterWheelRadiusM, wheelbaseM, trackM }: VehicleSpec): number {
  const rear = Math.sqrt(minOuterWheelRadiusM ** 2 - wheelbaseM ** 2) - trackM / 2;
  return Math.hypot(rear, wheelbaseM);
}

export interface Point {
  u: number;
  v: number;
}

export interface Pose {
  front: Point;
  rear: Point;
  /** 車身方向，弧度，由 +u 起算 */
  heading: number;
}

/** 前軸中心的行進路徑：以弧長取位置與切線方向 */
export interface FrontPath {
  lengthM: number;
  at: (s: number) => Point & { direction: number };
}

/**
 * 右轉路徑：沿 u = offset 往 +v 直行，以半徑 radius 轉 90 度，再沿 v = offset 往 −u 直行。
 * (u, v) 是右轉角座標（見 geometry.ts）；這個座標系裡右轉是角度增加。
 */
export function rightTurnPath(
  offsetM: number,
  radiusM: number,
  leadInM: number,
  leadOutM: number,
): FrontPath {
  const centre = offsetM - radiusM;
  const arc = (radiusM * Math.PI) / 2;
  return {
    lengthM: leadInM + arc + leadOutM,
    at(s) {
      if (s <= leadInM) return { u: offsetM, v: centre - (leadInM - s), direction: Math.PI / 2 };
      if (s <= leadInM + arc) {
        const angle = (s - leadInM) / radiusM;
        return {
          u: centre + radiusM * Math.cos(angle),
          v: centre + radiusM * Math.sin(angle),
          direction: Math.PI / 2 + angle,
        };
      }
      return { u: centre - (s - leadInM - arc), v: offsetM, direction: Math.PI };
    },
  };
}

/**
 * 單體車運動學模型：後軸中心沿車身方向前進（牽引曲線），
 * dθ/ds = sin(φ − θ) / L，φ 為前軸路徑切線方向。以四階 Runge–Kutta 積分。
 */
export function followPath(path: FrontPath, wheelbaseM: number, stepM = 0.1): Pose[] {
  const steps = Math.ceil(path.lengthM / stepM);
  const h = path.lengthM / steps;
  const rate = (s: number, theta: number) => Math.sin(path.at(s).direction - theta) / wheelbaseM;

  let theta = path.at(0).direction;
  const poses: Pose[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = i * h;
    const { u, v } = path.at(s);
    poses.push({
      front: { u, v },
      rear: { u: u - wheelbaseM * Math.cos(theta), v: v - wheelbaseM * Math.sin(theta) },
      heading: theta,
    });
    const k1 = rate(s, theta);
    const k2 = rate(s + h / 2, theta + (h / 2) * k1);
    const k3 = rate(s + h / 2, theta + (h / 2) * k2);
    const k4 = rate(s + h, theta + h * k3);
    theta += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return poses;
}

/** 車身座標：along 由後軸往前為正，side 往右側為正 */
export function bodyPoint({ rear, heading }: Pose, along: number, side: number): Point {
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  // 這個座標系裡右手邊是 heading + 90 度
  return { u: rear.u + along * cos - side * sin, v: rear.v + along * sin + side * cos };
}

export function bodyCorners(pose: Pose, spec: VehicleSpec): Point[] {
  const front = spec.wheelbaseM + spec.frontOverhangM;
  const rear = -spec.rearOverhangM;
  const half = spec.widthM / 2;
  return [
    bodyPoint(pose, front, -half),
    bodyPoint(pose, front, half),
    bodyPoint(pose, rear, half),
    bodyPoint(pose, rear, -half),
  ];
}
