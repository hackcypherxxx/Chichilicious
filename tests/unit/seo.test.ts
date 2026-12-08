import { describe, expect, it } from "vitest";
import { buildBreadcrumbJsonLd, buildHomeJsonLdGraph, buildPageMetadata } from "@/lib/seo";
import type { PublicSiteSettings } from "@/features/site/service";

describe("SEO helpers", () => {
  it("builds normalized canonical, OpenGraph, and Twitter metadata", () => {
    const meta = buildPageMetadata({
      title: "Available Chihuahua Puppies",
      description: "Browse home-raised American Chihuahua puppies.",
      path: "/puppies/",
    });

    expect(meta.alternates?.canonical).toBe("/puppies");
    expect(meta.openGraph?.url).toBe("/puppies");
    expect(meta.openGraph?.title).toBe("Available Chihuahua Puppies | Chichilicious Puppies");
    expect(meta.twitter?.title).toBe("Available Chihuahua Puppies | Chichilicious Puppies");
  });

  it("builds valid BreadcrumbList JSON-LD items", () => {
    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Available Puppies", path: "/puppies" },
    ]);

    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toHaveLength(2);
    expect(crumbs.itemListElement[0]?.position).toBe(1);
    expect(crumbs.itemListElement[1]?.item).toMatch(/\/puppies$/);
  });

  it("omits bracketed placeholders and collects valid social URLs in Organization graph", () => {
    const settings: PublicSiteSettings = {
      id: "test",
      businessName: "Chichilicious Puppies",
      tagline: "American Chihuahuas",
      locationDisplay: "Austin, TX",
      phone: "[OWNER PHONE]",
      email: "chichiliciouspuppies@gmail.com",
      responseTime: "within 24 hours",
      stateLicenseNumber: null,
      akcKennelName: null,
      clubMemberships: null,
      physicalMailingAddress: "[OWNER MAILING ADDRESS]",
      defaultDepositCents: null,
      placementFeeRangeNote: "",
      depositTermsSummary: "",
      includedWithPuppy: [],
      deliveryOptions: [],
      heroMedia: null,
      heroPhotoCredit: null,
      legalDisclaimer: "",
      healthGuaranteeMd: null,
      depositPolicyMd: null,
      deliveryPolicyMd: null,
      privacyPolicyMd: null,
      termsMd: null,
      socialLinks: {
        instagram: "https://instagram.com/chichiliciouspuppies",
        facebook: "not-a-url",
      },
      updatedAt: new Date(),
    };

    const graph = buildHomeJsonLdGraph(settings)["@graph"];
    const org = graph[1] as Record<string, unknown>;

    expect(org.email).toBe("chichiliciouspuppies@gmail.com");
    expect(org.telephone).toBeUndefined();
    expect(org.sameAs).toEqual(["https://instagram.com/chichiliciouspuppies"]);
    expect(org.address).toEqual({
      "@type": "PostalAddress",
      addressCountry: "US",
      addressLocality: "Austin",
      addressRegion: "TX",
    });
  });
});
