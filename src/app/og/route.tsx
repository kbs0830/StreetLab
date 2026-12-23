import { ImageResponse } from "next/og";
import { SEGMENT_CATALOG } from "@/domain/catalog";
import { evaluateStreet } from "@/domain/metrics";
import { parseOgDesign } from "@/domain/og-model";
import type { SegmentKind } from "@/domain/types";
import OpenGraphImage, { size } from "../opengraph-image";

const FILL: Record<SegmentKind, string> = {
  sidewalk: "#e7e3da",
  "marked-sidewalk": "#d9ead3",
  arcade: "#e2ddd2",
  buffer: "#cfe2c7",
  "refuge-island": "#cfe2c7",
  "bike-lane-protected": "#dce8f4",
  "bike-lane-painted": "#dce8f4",
  "bus-lane": "#d0e1f2",
  "lrt-lane": "#d7e7e0",
  "motor-lane": "#c8c5be",
  "scooter-lane": "#c8c5be",
  "left-turn-lane": "#c8c5be",
  "curb-zone": "#dad6ce",
  "bus-bay": "#d0e1f2",
};

const BAR_W = 1040;

/**
 * 設計分享連結的 OG 圖：/og?w=20&s=...&name=...
 * 只用拉丁字母繪製（內建字型沒有中文字形），參數無效時退回站台預設卡。
 */
export function GET(request: Request): Response {
  const query = new URL(request.url).searchParams;
  const og = parseOgDesign(query.get("w"), query.get("s"), query.get("name"));
  if (!og) return OpenGraphImage();

  const { design, latinName } = og;
  const metrics = evaluateStreet(design);
  const used = design.segments.reduce((sum, seg) => sum + seg.widthM, 0);
  const pxPerM = BAR_W / Math.max(design.rowWidthM, used);
  const stats = [
    ["TWO-WAY CAPACITY", `${metrics.capacityPph.total.toLocaleString("en-US")} people/h`],
    ["SENIOR CROSSING", `${metrics.crossingTimeSeniorS} s (${metrics.maxContinuousCrossingM} m)`],
    ["PHYSICAL SIDEWALK", `${metrics.physicalSidewalkWidthM} m · LOS ${metrics.pedestrianLos}`],
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafaf8",
          color: "#1a1a1a",
          padding: "48px 64px",
          border: "16px solid #f0ede8",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: "0.14em", color: "#6b6b6b" }}>
            STREETLAB · STREET CROSS-SECTION
          </div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 600 }}>
            {latinName ?? `${design.rowWidthM} m right-of-way`}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#5f5f5a" }}>
            {`Right-of-way ${design.rowWidthM} m · allocated ${Math.round(used * 100) / 100} m`}
          </div>
        </div>

        <div style={{ display: "flex", width: BAR_W, height: 180, border: "1px solid #d8d4cc" }}>
          {design.segments.map((seg) => {
            const width = seg.widthM * pxPerM;
            return (
              <div
                key={seg.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  width,
                  height: "100%",
                  overflow: "hidden",
                  backgroundColor: FILL[seg.kind],
                  borderRight: "1px solid #fafaf8",
                  fontSize: width < 60 ? 14 : 18,
                  textAlign: "center",
                }}
              >
                {width >= 90 && (
                  <div style={{ display: "flex", justifyContent: "center", padding: "0 4px" }}>
                    {SEGMENT_CATALOG[seg.kind].en}
                  </div>
                )}
                {width >= 34 && <div style={{ display: "flex" }}>{`${seg.widthM}m`}</div>}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {stats.map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", fontSize: 18, color: "#6b6b6b" }}>{label}</div>
              <div style={{ display: "flex", fontSize: 32, color: "#2d5a8e" }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, color: "#6b6b6b" }}>
          <span>PINGWEI LI</span>
          <span>Model estimates · github.com/kbs0830/StreetLab</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
