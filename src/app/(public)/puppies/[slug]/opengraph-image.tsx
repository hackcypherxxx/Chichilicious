import { ImageResponse } from "next/og";
import { getPuppyBySlug } from "@/features/puppies/service";
import { computeAgeFromDob } from "@/lib/utils";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const puppy = await getPuppyBySlug(slug);

  const name = puppy?.name || "Chichilicious Puppies";
  const subtitle = puppy
    ? `${puppy.sex === "male" ? "Male" : "Female"} · ${puppy.coatType === "long" ? "Long Coat" : "Smooth Coat"} · ${puppy.coatColor} · ${computeAgeFromDob(puppy.dob)}`
    : "Thoughtfully Raised American Chihuahuas";
  const status = puppy ? puppy.status.toUpperCase() : "AMERICAN CHIHUAHUA BREEDER";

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
        padding: "64px",
        border: "16px solid #111111",
        fontFamily: "Georgia, serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "22px",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}
      >
        <span>Chichilicious Puppies</span>
        <span
          style={{
            backgroundColor: "#D9541E",
            color: "#111111",
            padding: "8px 20px",
            borderRadius: "999px",
            fontSize: "18px",
            fontWeight: 600,
          }}
        >
          {status}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <div style={{ fontSize: "76px", lineHeight: 1.1 }}>{name}</div>
        <div style={{ fontSize: "30px", color: "#4A4844", fontFamily: "sans-serif" }}>
          {subtitle}
        </div>
      </div>

      <div
        style={{
          fontSize: "22px",
          color: "#B03E11",
          borderTop: "2px solid #D9D1C1",
          paddingTop: "24px",
          fontFamily: "sans-serif",
        }}
      >
        A Little Companion. A Lifetime of Love.
      </div>
    </div>,
    { ...size }
  );
}
