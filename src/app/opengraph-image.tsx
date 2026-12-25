/* eslint-disable @next/next/no-img-element */
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Dhruv Rajput — Portfolio, Blog & AI Digital Twin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function getProfileDataUri(): string | null {
  try {
    const imgPath = path.join(process.cwd(), "public", "images", "dhruv-profile.jpg");
    const buf = fs.readFileSync(imgPath);
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export default function OpenGraphImage() {
  const profileSrc = getProfileDataUri();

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
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
              <path
                d="M32 52.5 V11.5 H40 A10.25 10.25 0 0 1 40 32 H24 A10.25 10.25 0 0 0 24 52.5 H32 Z"
                stroke="#34d399"
                strokeWidth="6.0"
                strokeLinejoin="miter"
              />
              <path
                d="M21.4 19.4 L42.6 44.6"
                stroke="#09090b"
                strokeWidth="8.6"
                strokeLinecap="butt"
              />
              <polygon
                points="11.7,7.8 21.9,23.1 39.0,43.5 52.3,56.2 42.1,40.9 25.0,20.5"
                fill="#ffffff"
              />
            </svg>
            <span style={{ fontSize: "26px", fontWeight: 600, color: "#f4f4f5" }}>
              dhruvrajput.dev
            </span>
          </div>

          {profileSrc ? (
            <img
              src={profileSrc}
              alt="Dhruv Rajput"
              width={112}
              height={112}
              style={{
                borderRadius: "28px",
                objectFit: "cover",
                border: "3px solid rgba(52, 211, 153, 0.55)",
              }}
            />
          ) : null}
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
