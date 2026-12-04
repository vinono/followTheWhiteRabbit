import { ImageResponse } from "next/og";
import { artworks, exhibition } from "../content/artworks";

export const alt = `${exhibition.title} — ${exhibition.description}`;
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
          alignItems: "center",
          justifyContent: "center",
          background: "#f8f8f5",
          padding: "56px",
          color: "#222222",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#ffffff",
            border: "1px solid #dededb",
            boxShadow: "0 12px 36px rgba(20, 20, 20, 0.08)",
            padding: "56px 68px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "16px",
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "#767676",
            }}
          >
            <span>{exhibition.eyebrow}</span>
            <span>{exhibition.collectionLabel} · 01 — {String(artworks.length).padStart(2, "0")}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "76px",
                lineHeight: 1.05,
                letterSpacing: "-0.03em",
                color: "#1a1a18",
              }}
            >
              {exhibition.title}
            </div>
            <div
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "26px",
                lineHeight: 1.5,
                color: "#575750",
              }}
            >
              {exhibition.description}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid #ecece7",
              paddingTop: "24px",
              fontSize: "15px",
              letterSpacing: "0.18em",
              color: "#8a8a82",
            }}
          >
            <span>ONLINE PHOTOGRAPHY EXHIBITION</span>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "999px",
                  border: "1.5px solid #cfcfc7",
                  background: "#f2f2ed",
                }}
              />
              <span>PAUSE &amp; WAIT</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
