import "server-only";
import { cache } from "react";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { ensureDatabaseInitialized } from "@/lib/db/bootstrap";
import { getLocalStore, type LocalSiteSettings } from "@/lib/db/local-store";
import type { SiteDeliveryOption, SiteSocialLinks } from "@/lib/db/schema";
import { cachedServerRead } from "@/lib/cache";
import { logger } from "@/lib/logger";

export interface PublicSiteSettings {
  id: string;
  businessName: string;
  tagline: string;
  locationDisplay: string;
  phone: string;
  email: string;
  responseTime: string;
  stateLicenseNumber: string | null;
  akcKennelName: string | null;
  clubMemberships: string | null;
  physicalMailingAddress: string;
  defaultDepositCents: number | null;
  placementFeeRangeNote: string;
  depositTermsSummary: string;
  includedWithPuppy: string[];
  deliveryOptions: SiteDeliveryOption[];
  heroMedia: {
    publicId: string;
    altText: string;
    credit: string | null;
    focalX: number;
    focalY: number;
  } | null;
  heroPhotoCredit: string | null;
  legalDisclaimer: string;
  healthGuaranteeMd: string | null;
  depositPolicyMd: string | null;
  deliveryPolicyMd: string | null;
  privacyPolicyMd: string | null;
  termsMd: string | null;
  socialLinks: SiteSocialLinks;
  updatedAt: Date;
}

export interface PublicTestimonial {
  id: string;
  familyName: string;
  location: string;
  puppyName: string | null;
  quote: string;
  isSample: boolean;
  createdAt: Date;
}

export const getSiteSettings = cache(async (): Promise<PublicSiteSettings> => {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const s: LocalSiteSettings = store.settings;
    const heroAsset = s.heroMediaAssetId
      ? store.mediaAssets.find((m) => m.id === s.heroMediaAssetId)
      : undefined;

    return {
      ...s,
      heroMedia: heroAsset
        ? {
            publicId: heroAsset.publicId,
            altText: heroAsset.altText,
            credit: heroAsset.credit || s.heroPhotoCredit,
            focalX: heroAsset.focalX,
            focalY: heroAsset.focalY,
          }
        : null,
    };
  }

  return cachedServerRead(
    "site:settings:default",
    { ttlMs: 60_000, tags: ["site-settings", "media"] },
    async () => {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        // Single LEFT JOIN eliminates the 2nd sequential roundtrip for hero media
        const [joined] = await db
          .select({
            settings: schema.siteSettings,
            heroAsset: schema.mediaAssets,
          })
          .from(schema.siteSettings)
          .leftJoin(
            schema.mediaAssets,
            eq(schema.siteSettings.heroMediaAssetId, schema.mediaAssets.id)
          )
          .where(eq(schema.siteSettings.key, "default"))
          .limit(1);

        if (!joined?.settings) {
          const fallback = getLocalStore().settings;
          return { ...fallback, heroMedia: null };
        }

        const row = joined.settings;
        const asset = joined.heroAsset;
        const heroMedia: PublicSiteSettings["heroMedia"] = asset
          ? {
              publicId: asset.publicId,
              altText: asset.altText,
              credit: asset.credit || row.heroPhotoCredit,
              focalX: asset.focalX,
              focalY: asset.focalY,
            }
          : null;

        return {
          id: row.id,
          businessName: row.businessName,
          tagline: row.tagline,
          locationDisplay: row.locationDisplay,
          phone: row.phone,
          email: row.email,
          responseTime: row.responseTime,
          stateLicenseNumber: row.stateLicenseNumber,
          akcKennelName: row.akcKennelName,
          clubMemberships: row.clubMemberships,
          physicalMailingAddress: row.physicalMailingAddress,
          defaultDepositCents: row.defaultDepositCents,
          placementFeeRangeNote: row.placementFeeRangeNote,
          depositTermsSummary: row.depositTermsSummary,
          includedWithPuppy: row.includedWithPuppy,
          deliveryOptions: row.deliveryOptions,
          heroMedia,
          heroPhotoCredit: row.heroPhotoCredit,
          legalDisclaimer: row.legalDisclaimer,
          healthGuaranteeMd: row.healthGuaranteeMd,
          depositPolicyMd: row.depositPolicyMd,
          deliveryPolicyMd: row.deliveryPolicyMd,
          privacyPolicyMd: row.privacyPolicyMd,
          termsMd: row.termsMd,
          socialLinks: row.socialLinks,
          updatedAt: row.updatedAt,
        };
      } catch (err) {
        logger.error("db.site_settings_query_failed", {
          hint: "Ensure migrations have been applied (npm run db:migrate) and DATABASE_URL is reachable.",
          error: err instanceof Error ? err.message : "unknown",
        });
        if (process.env.APP_ENV === "production") throw err;
        const fallback = getLocalStore().settings;
        return { ...fallback, heroMedia: null };
      }
    }
  );
});

/**
 * Returns ONLY testimonials where consent_verified = true AND is_approved = true AND deleted_at IS NULL.
 * Never fabricates reviews.
 */
export const getApprovedTestimonials = cache(async (): Promise<PublicTestimonial[]> => {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.testimonials
      .filter((t) => t.consentVerified && t.isApproved && !t.deletedAt)
      .map((t) => ({
        id: t.id,
        familyName: t.familyName,
        location: t.location,
        puppyName: t.puppyName,
        quote: t.quote,
        isSample: t.isSample,
        createdAt: t.createdAt,
      }));
  }

  return cachedServerRead(
    "site:testimonials:approved",
    { ttlMs: 60_000, tags: ["testimonials"] },
    async () => {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        const rows = await db
          .select()
          .from(schema.testimonials)
          .where(
            and(
              eq(schema.testimonials.consentVerified, true),
              eq(schema.testimonials.isApproved, true),
              isNull(schema.testimonials.deletedAt)
            )
          )
          .orderBy(desc(schema.testimonials.createdAt));

        return rows.map((t) => ({
          id: t.id,
          familyName: t.familyName,
          location: t.location,
          puppyName: t.puppyName,
          quote: t.quote,
          isSample: t.isSample,
          createdAt: t.createdAt,
        }));
      } catch (err) {
        logger.error("db.testimonials_query_failed", {
          hint: "Run npm run db:migrate if tables do not exist yet.",
          error: err instanceof Error ? err.message : "unknown",
        });
        if (process.env.APP_ENV === "production") throw err;
        return [];
      }
    }
  );
});
