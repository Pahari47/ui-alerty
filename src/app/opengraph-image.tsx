import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Alerty. Cron job monitoring that alerts when a ping is late.";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function Image() {
  const icon = await readFile(join(process.cwd(), "public/alerty-icon.jpg"));
  const iconSrc = `data:image/jpeg;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: "#FAF9F7",
          padding: "72px 80px",
        }}
      >
        <div
          style={{
            width: 280,
            height: 280,
            display: "flex",
            overflow: "hidden",
            borderRadius: 64,
            flexShrink: 0,
          }}
        >
          <img src={iconSrc} width={340} height={340} alt="" style={{ margin: -30 }} />
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            marginLeft: 56,
          }}
        >
          <div
            style={{
              display: "flex",
              color: "#264F33",
              fontSize: 42,
              fontWeight: 600,
              letterSpacing: -0.5,
            }}
          >
            Alerty
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 28,
              color: "#1A1A1A",
              fontSize: 54,
              fontWeight: 600,
              letterSpacing: -1.1,
              lineHeight: 1.12,
            }}
          >
            <div style={{ display: "flex" }}>Cron job monitoring that alerts</div>
            <div style={{ display: "flex" }}>when a ping is late</div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
