import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          padding: "56px 64px",
          border: "16px solid #f0ede8",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: "0.14em",
            color: "#6b6b6b",
          }}
        >
          STREETLAB · PEOPLE-ORIENTED STREET DESIGN
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: "-0.02em" }}>
            StreetLab TW
          </div>
          <div style={{ fontSize: 28, color: "#5f5f5a" }}>
            Cross-Section Editor · Two-way People/Hour · Pedestrian LOS · TW / JP / NL
          </div>
        </div>

        {/* Minimalist cross-section bar graphic */}
        <div
          style={{
            display: "flex",
            width: "100%",
            height: 44,
            borderRadius: 4,
            overflow: "hidden",
            border: "1px solid #d8d4cc",
          }}
        >
          <div style={{ width: "15%", backgroundColor: "#e7e3da" }} />
          <div style={{ width: "10%", backgroundColor: "#cfe2c7" }} />
          <div style={{ width: "12%", backgroundColor: "#dce8f4" }} />
          <div style={{ width: "20%", backgroundColor: "#c8c5be" }} />
          <div style={{ width: "10%", backgroundColor: "#2d5a8e" }} />
          <div style={{ width: "20%", backgroundColor: "#c8c5be" }} />
          <div style={{ width: "13%", backgroundColor: "#e7e3da" }} />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 20,
            color: "#6b6b6b",
          }}
        >
          <span>PINGWEI LI</span>
          <span>github.com/kbs0830/StreetLab</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
