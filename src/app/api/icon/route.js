import { ImageResponse } from "next/og";

export async function GET(req) {
  const url = new URL(req.url);
  const size = url.searchParams.get("size") === "512" ? 512 : 192;
  const radius = Math.round(size * 0.22);
  const fontSize = Math.round(size * 0.48);

  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          fontWeight: 800,
          fontSize,
          fontFamily: "sans-serif",
        }}
      >
        SM
      </div>
    ),
    { width: size, height: size }
  );
}
