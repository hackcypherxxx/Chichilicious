import { describe, it, expect } from "vitest";
import { colorTokens, contrastRatio, blendHex } from "@/lib/design-tokens";

describe("WCAG 2.2 AA Three-Color Palette Contrast Audit", () => {
  it("passes >= 4.5:1 for all normal text & CTA pairs across Cream, Ink Black, and Burnt Orange", () => {
    const pairs: { name: string; fg: string; bg: string }[] = [
      { name: "Ink on Cream (Body & Headings)", fg: colorTokens.ink, bg: colorTokens.cream },
      {
        name: "Ink on Cream Elevated (Cards & Inputs)",
        fg: colorTokens.ink,
        bg: colorTokens.creamElevated,
      },
      {
        name: "Ink on Cream Subtle (Alternate Bands)",
        fg: colorTokens.ink,
        bg: colorTokens.creamSubtle,
      },
      {
        name: "Muted Ink (72%) on Cream",
        fg: blendHex(colorTokens.ink, colorTokens.cream, 0.72),
        bg: colorTokens.cream,
      },
      {
        name: "Muted Ink (72%) on Cream Elevated",
        fg: blendHex(colorTokens.ink, colorTokens.creamElevated, 0.72),
        bg: colorTokens.creamElevated,
      },
      {
        name: "Muted Ink (72%) on Cream Subtle",
        fg: blendHex(colorTokens.ink, colorTokens.creamSubtle, 0.72),
        bg: colorTokens.creamSubtle,
      },
      {
        name: "Cream on Ink (Dark Bands, Sidebar & Footer)",
        fg: colorTokens.cream,
        bg: colorTokens.ink,
      },
      {
        name: "Muted Cream (75%) on Ink",
        fg: blendHex(colorTokens.cream, colorTokens.ink, 0.75),
        bg: colorTokens.ink,
      },
      {
        name: "Ink on Burnt Orange (Primary CTA Button)",
        fg: colorTokens.ink,
        bg: colorTokens.burntOrange,
      },
      {
        name: "Burnt Orange on Ink (Dark Band Links & Highlights)",
        fg: colorTokens.burntOrange,
        bg: colorTokens.ink,
      },
      {
        name: "Burnt Orange Text on Cream (Interactive Links)",
        fg: colorTokens.burntOrangeText,
        bg: colorTokens.cream,
      },
      {
        name: "Burnt Orange Text on Cream Elevated",
        fg: colorTokens.burntOrangeText,
        bg: colorTokens.creamElevated,
      },
      {
        name: "Success on Cream",
        fg: colorTokens.success,
        bg: colorTokens.cream,
      },
      {
        name: "Danger on Danger Surface",
        fg: colorTokens.danger,
        bg: colorTokens.dangerSurface,
      },
      {
        name: "Warning on Warning Surface",
        fg: colorTokens.warning,
        bg: colorTokens.warningSurface,
      },
    ];

    for (const pair of pairs) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(
        ratio,
        `${pair.name} (${pair.fg} on ${pair.bg}) ratio=${ratio}`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("confirms primary Burnt Orange (#D9541E) meets >= 3:1 UI component contrast against Cream", () => {
    expect(contrastRatio(colorTokens.burntOrange, colorTokens.cream)).toBeGreaterThanOrEqual(3.0);
  });
});
