import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Dhruv Rajput — Portfolio, Blog & AI Digital Twin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090b",
          color: "#f4f4f5",
          padding: "64px 72px",
          border: "1px solid rgba(52, 211, 153, 0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              backgroundColor: "#34d399",
              color: "#042217",
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            DR
          </div>
          <span style={{ fontSize: "26px", fontWeight: 600, color: "#f4f4f5" }}>
            dhruvrajput.dev
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "900px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "20px",
              color: "#34d399",
              fontWeight: 600,
            }}
          >
            Toronto, ON · Billing, Data &amp; Practical AI
          </div>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            Dhruv Rajput
          </div>
          <div style={{ fontSize: "28px", lineHeight: 1.4, color: "#9ca3af" }}>
            Turning messy operational workflows into clear Power BI dashboards, traceable WMS
            systems, and Gemini-powered automation.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#9ca3af",
          }}
        >
          <span>Portfolio · Writing · Interactive AI Digital Twin</span>
          <span style={{ color: "#34d399", fontWeight: 600 }}>✦ Ask AI Twin</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
