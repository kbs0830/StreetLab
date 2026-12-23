import { SEGMENT_CATALOG } from "./catalog";
import type { LaneDirection, SegmentKind, StreetSegment } from "./types";

export const DIRECTION_ARROWS = { up: "↑", down: "↓", bi: "↕" } as const satisfies Record<
  LaneDirection,
  string
>;

/**
 * 每段的行車方向；沒有方向性的元件回 null。
 * 沒指定時依台灣靠右行駛推定：同一種車道由左到右，左半是 down、右半是 up，奇數條的正中間那條算雙向。
 */
export function resolveDirections(
  segments: readonly StreetSegment[],
): (LaneDirection | null)[] {
  const totals = new Map<SegmentKind, number>();
  for (const { kind } of segments) totals.set(kind, (totals.get(kind) ?? 0) + 1);

  const seen = new Map<SegmentKind, number>();
  return segments.map(({ kind, direction }) => {
    if (!SEGMENT_CATALOG[kind].hasDirection) return null;
    const order = seen.get(kind) ?? 0;
    seen.set(kind, order + 1);
    if (direction) return direction;

    const total = totals.get(kind)!;
    const mirrored = total - 1 - order;
    if (order === mirrored) return "bi";
    return order < mirrored ? "down" : "up";
  });
}

export function flipDirection(direction: LaneDirection): LaneDirection {
  if (direction === "bi") return "bi";
  return direction === "up" ? "down" : "up";
}
