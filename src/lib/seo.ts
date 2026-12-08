import type { Metadata } from "next";
import type { PublicSiteSettings } from "@/features/site/service";
import { getSiteUrl } from "@/lib/site-url";

export const SITE_NAME = "Chichilicious Puppies";

export interface PageMetadataInput {
  title: string;
  description: string;
  /** Leading-slash canonical path, e.g. "/" or "/puppies". */
  path: string;
  imageUrl?: string;
  imageAlt?: string;
  keywords?: string[];
  noIndex?: boolean;
}

/**
 * Builds consistent Next.js Metadata with an explicit canonical URL,
 * OpenGraph tags, and Twitter card metadata resolved against metadataBase.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  imageUrl,
  imageAlt,
  keywords,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const normalizedPath = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  const fullTitle = normalizedPath === "/" ? title : `${title} | ${SITE_NAME}`;

  return {
    title: normalizedPath === "/" ? { absolute: title } : title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      url: normalizedPath,
      title: fullTitle,
      description,
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
                alt: imageAlt || fullTitle,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/**
 * Builds a Schema.org BreadcrumbList node for rich breadcrumb trails in Google Search.
 */
export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => {
      const normalized = item.path === "/" ? "" : `/${item.path.replace(/^\/+|\/+$/g, "")}`;
      return {
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        item: `${siteUrl}${normalized}`,
      };
    }),
  };
}

function isPlaceholderValue(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.includes("[") || trimmed.includes("]");
}

function collectSameAsUrls(settings: PublicSiteSettings): string[] {
  const candidates = [
    settings.socialLinks.instagram,
    settings.socialLinks.facebook,
    settings.socialLinks.youtube,
    settings.socialLinks.tiktok,
  ];

  const valid: string[] = [];
  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        valid.push(parsed.toString());
      }
    } catch {
      // Skip non-URL values
    }
  }
  return valid;
}

/**
 * Builds a rich, factual Schema.org @graph (WebSite + LocalBusiness / Organization)
 * using verified site settings and omitting placeholder fields cleanly.
 */
export function buildHomeJsonLdGraph(settings: PublicSiteSettings) {
  const siteUrl = getSiteUrl();
  const sameAs = collectSameAsUrls(settings);
  const logoUrl = `${siteUrl}/images/brand/chichi-email-mark.png`;
  const heroImageUrl = `${siteUrl}/opengraph-image`;

  const organizationNode: Record<string, unknown> = {
    "@type": ["LocalBusiness", "Organization"],
    "@id": `${siteUrl}/#organization`,
    name: settings.businessName,
    alternateName: "chichi.",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: logoUrl,
    },
    image: heroImageUrl,
    description:
      "Home-raised American Chihuahua breeder dedicated to documented veterinary health screening, gentle early socialization, honest sizing, and lifelong family stewardship.",
    areaServed: {
      "@type": "Country",
      name: "United States",
    },
    knowsAbout: [
      "American Chihuahua",
      "Smooth Coat Chihuahua",
      "Long Coat Chihuahua",
      "Canine Health Screening",
      "Early Puppy Socialization",
    ],
  };

  if (!isPlaceholderValue(settings.email)) {
    organizationNode.email = settings.email.trim();
  }
  if (!isPlaceholderValue(settings.phone)) {
    organizationNode.telephone = settings.phone.trim();
  }

  const address: Record<string, string> = {
    "@type": "PostalAddress",
    addressCountry: "US",
  };
  let hasAddressField = false;

  if (!isPlaceholderValue(settings.physicalMailingAddress)) {
    address.streetAddress = settings.physicalMailingAddress.trim();
    hasAddressField = true;
  }
  if (!isPlaceholderValue(settings.locationDisplay)) {
    const parts = settings.locationDisplay
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      address.addressLocality = parts[0]!;
      address.addressRegion = parts[1]!;
      hasAddressField = true;
    } else if (parts.length === 1) {
      address.addressRegion = parts[0]!;
      hasAddressField = true;
    }
  }
  if (hasAddressField) {
    organizationNode.address = address;
  }

  if (sameAs.length > 0) {
    organizationNode.sameAs = sameAs;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: settings.businessName,
        description:
          "Discover our home-raised American Chihuahua puppies, documented veterinary health standards, parent pedigrees, and transparent family placement process.",
        inLanguage: "en-US",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      organizationNode,
    ],
  };
}
