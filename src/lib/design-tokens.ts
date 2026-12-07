/**
 * Chichilicious Puppies — Three-Color Editorial Design Tokens
 *
 * Official Visual Identity:
 * - Cream (#F3EEE3): Primary background, large content sections, warm panels, forms, light nav (65–75%).
 * - Ink Black (#111111): Primary headings, body text, icons, dark sections, admin sidebar, footer, structural borders (20–30%).
 * - Burnt Orange (#D9541E): Primary action color — CTAs, submit/save/create buttons, key interactive states & highlights (5–10%).
 *
 * WCAG 2.2 AA Contrast Guarantees:
 * - Ink (#111111) on Cream (#F3EEE3): 16.32:1 (AAA)
 * - Cream (#F3EEE3) on Ink (#111111): 16.32:1 (AAA)
 * - Ink (#111111) at 72% on Cream (#F3EEE3): 7.08:1 (AAA)
 * - Ink (#111111) on Burnt Orange (#D9541E): 4.71:1 (AA >= 4.5:1 for primary CTA buttons)
 * - Burnt Orange (#D9541E) on Ink (#111111): 4.71:1 (AA >= 4.5:1 on dark sections)
 * - Burnt Orange Text (#B03E11) on Cream (#F3EEE3): 5.12:1 (AA >= 4.5:1 for small text links)
 */

export const colorTokens = {
  cream: "#F3EEE3",
  creamSubtle: "#E9E4DB",
  creamElevated: "#F9F6EF",
  white: "#FFFFFF",
  softSage: "#A5AD91",
  ink: "#111111",
  inkMuted: "rgba(17, 17, 17, 0.72)",
  burntOrange: "#D9541E",
  burntOrangeHover: "#C44816",
  burntOrangeActive: "#B03E11",
  burntOrangeText: "#B03E11",
  // Semantic feedback colors kept visually distinct from Burnt Orange primary CTAs
  success: "#1F6B43",
  successSurface: "#E9F2EC",
  danger: "#9E2424",
  dangerSurface: "#F9ECEC",
  warning: "#7D500E",
  warningSurface: "#F7EFE0",
} as const;

export const radiusTokens = {
  card: "0.75rem", // 12px
  control: "0.5rem", // 8px
  pill: "9999px",
} as const;

export const typographyTokens = {
  serifVar: "var(--font-cormorant)",
  sansVar: "var(--font-dm-sans)",
  bodyMinPx: 16,
  bodyLineHeight: 1.65,
  measureMaxCh: 66,
} as const;

/**
 * Relative luminance per WCAG 2.2 specification
 */
export function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * WCAG 2.2 contrast ratio between two hex colors
 */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Blend an alpha foreground hex over an opaque background hex
 */
export function blendHex(fgHex: string, bgHex: string, alpha: number): string {
  const f = fgHex.replace("#", "");
  const b = bgHex.replace("#", "");
  const mix = (fc: number, bc: number) => Math.round(fc * alpha + bc * (1 - alpha));
  const r = mix(parseInt(f.slice(0, 2), 16), parseInt(b.slice(0, 2), 16));
  const g = mix(parseInt(f.slice(2, 4), 16), parseInt(b.slice(2, 4), 16));
  const bl = mix(parseInt(f.slice(4, 6), 16), parseInt(b.slice(4, 6), 16));
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
