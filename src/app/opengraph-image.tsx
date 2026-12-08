import { ImageResponse } from "next/og";

export const alt = "Chichilicious Puppies — Thoughtfully Raised American Chihuahuas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#F3EEE3",
        color: "#111111",
        padding: "56px 64px",
        border: "14px solid #111111",
        fontFamily: "Georgia, serif",
      }}
    >
      {/* Top Masthead */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "2px solid #D9D1C1",
          paddingBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
          <span
            style={{
              fontSize: "44px",
              fontWeight: 700,
              letterSpacing: "-0.04em",
              fontFamily: "sans-serif",
            }}
          >
            chichi
          </span>
          <span
            style={{
              fontSize: "48px",
              fontWeight: 700,
              color: "#D9541E",
              fontFamily: "sans-serif",
            }}
          >
            .
          </span>
        </div>

        <span
          style={{
            backgroundColor: "#111111",
            color: "#F3EEE3",
            padding: "10px 22px",
            borderRadius: "999px",
            fontSize: "16px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            fontFamily: "sans-serif",
            fontWeight: 600,
          }}
        >
          American Chihuahua Breeder
        </span>
      </div>

      {/* Editorial Centerpiece */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: "72px",
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: "#111111",
          }}
        >
          <span>A little companion that</span>
          <span style={{ fontStyle: "italic", color: "#B03E11" }}>never leaves your side.</span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: "26px",
            lineHeight: 1.45,
            color: "#4A4844",
            fontFamily: "sans-serif",
          }}
        >
          Home-raised American Chihuahua puppies with documented veterinary health testing, twelve
          weeks of gentle socialization, and lifelong breeder guidance.
        </div>
      </div>

      {/* Bottom Trust Ribbon */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid #D9D1C1",
          paddingTop: "22px",
          fontFamily: "sans-serif",
          fontSize: "19px",
          color: "#4A4844",
        }}
      >
        <span style={{ color: "#111111", fontWeight: 600 }}>chichiliciouspuppies.com</span>
        <span style={{ color: "#B03E11", fontWeight: 600 }}>
          Health-Tested Parents &middot; Home Raised &middot; Nationwide Escort
        </span>
      </div>
    </div>,
    { ...size }
  );
}
