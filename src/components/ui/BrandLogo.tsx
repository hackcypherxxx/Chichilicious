import * as React from "react";
import { cn } from "@/lib/utils";

export interface BrandMarkProps extends React.SVGProps<SVGSVGElement> {
  /**
   * "brand" renders the solid architectural monogram tile with the Burnt Orange spark.
   * "monochrome" renders a subtle outline mark for watermark/placeholder plates.
   */
  tone?: "brand" | "monochrome";
  /**
   * "light" renders an Ink tile for light Cream backgrounds;
   * "dark" renders a Cream tile for dark Ink backgrounds.
   */
  surface?: "light" | "dark";
}

/**
 * Bespoke rounded-square monogram mark:
 * Sculpted geometric Chihuahua ears seamlessly framing an open "C" crest,
 * anchored by a signature Burnt Orange jewel dot. Crisp from 20px to 64px.
 */
export function BrandMark({
  tone = "brand",
  surface = "light",
  className,
  ...props
}: BrandMarkProps) {
  const isMonochrome = tone === "monochrome";
  const tileFill = isMonochrome
    ? "none"
    : surface === "dark"
      ? "var(--color-cream)"
      : "var(--color-ink)";
  const glyphStroke = isMonochrome
    ? "currentColor"
    : surface === "dark"
      ? "var(--color-ink)"
      : "var(--color-cream)";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      {...props}
    >
      {/* Rounded-square architectural emblem tile */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        fill={tileFill}
        stroke={isMonochrome ? "currentColor" : "none"}
        strokeWidth={isMonochrome ? "1.5" : undefined}
        strokeOpacity={isMonochrome ? "0.45" : undefined}
      />

      {/* Sculpted twin Chihuahua ears crowning a clean geometric C monogram */}
      <path
        d="M12.2 15.8L10.4 9.6C10.2 8.9 11.0 8.4 11.6 8.85L16.3 12.45C17.45 12.1 18.7 11.9 20 11.9C21.3 11.9 22.55 12.1 23.7 12.45L28.4 8.85C29.0 8.4 29.8 8.9 29.6 9.6L27.8 15.8"
        stroke={glyphStroke}
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27.3 25.9C25.55 28.45 22.95 30 19.95 30C14.8 30 11.1 26.25 11.1 21.15C11.1 18.85 11.85 16.85 13.1 15.35"
        stroke={glyphStroke}
        strokeWidth="2.65"
        strokeLinecap="round"
      />

      {/* Signature Burnt Orange focal spark */}
      <circle
        cx="26.5"
        cy="20.6"
        r="2.8"
        fill={isMonochrome ? "currentColor" : "var(--color-burnt-orange)"}
        fillOpacity={isMonochrome ? "0.55" : "1"}
      />
    </svg>
  );
}

export interface BrandLogoProps {
  /** Accessible full site name kept for screen readers; visual lockup uses the short brand mark. */
  businessName?: string;
  /** Optional compact studio pill (e.g. "Studio") next to the short wordmark. */
  subtitle?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Short, ultra-brandable identity lockup: [Monogram Tile] chichi.
 * Intentionally concise rather than spelling out the full website title.
 */
export function BrandLogo({
  businessName = "Chichilicious Puppies",
  subtitle,
  variant = "light",
  size = "md",
  className,
}: BrandLogoProps) {
  const isDark = variant === "dark";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark
        surface={isDark ? "dark" : "light"}
        className={cn(size === "sm" ? "h-8 w-8" : "h-9 w-9")}
      />
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "font-sans font-bold tracking-[-0.048em] leading-none",
            size === "sm" ? "text-[1.28rem]" : "text-[1.45rem]",
            isDark ? "text-cream" : "text-ink"
          )}
        >
          chichi
          <span className="text-burnt-orange">.</span>
        </span>
        {subtitle ? (
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-[0.14em]",
              isDark
                ? "border-cream/22 bg-cream/10 text-cream/85"
                : "border-ink/16 bg-white/80 text-ink/75"
            )}
          >
            {subtitle}
          </span>
        ) : null}
        <span className="sr-only">{subtitle ? `${businessName} ${subtitle}` : businessName}</span>
      </span>
    </span>
  );
}
