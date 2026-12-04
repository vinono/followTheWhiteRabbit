import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          padding: "20px",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "24px",
            background: "#fbfbf9",
            border: "3px solid #dcdcd4",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "999px",
              background: "#1e1e1c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.72)",
                transform: "translate(-7px, -7px)",
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
