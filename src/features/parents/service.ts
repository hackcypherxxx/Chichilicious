import "server-only";
import { cache } from "react";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { ensureDatabaseInitialized } from "@/lib/db/bootstrap";
import { getLocalStore } from "@/lib/db/local-store";
import { cachedServerRead } from "@/lib/cache";
import { logger } from "@/lib/logger";

export interface ParentProfileDTO {
  id: string;
  slug: string;
  name: string;
  registeredName: string | null;
  sex: "male" | "female";
  dob: string | null;
  coatType: "smooth" | "long";
  coatColor: string;
  weightLbs: number | null;
  akcNumber: string | null;
  titles: string | null;
  bio: string | null;
  isActive: boolean;
  isPublished: boolean;
  isSample: boolean;
  primaryPhoto: {
    publicId: string;
    altText: string;
    focalX: number;
    focalY: number;
    isRealInventoryPhoto: boolean;
  } | null;
  clearances: {
    id: string;
    testType: string;
    registry: string;
    result: string;
    certificateNumber: string | null;
    testedDate: string;
    isPublic: boolean;
  }[];
}

export interface UpcomingLitterDTO {
  id: string;
  slug: string;
  name: string;
  status: string;
  whelpDate: string | null;
  expectedWhelpDate: string | null;
  expectedGoHomeDate: string | null;
  expectedCoatTypes: string | null;
  expectedColors: string | null;
  waitlistOpen: boolean;
  notes: string | null;
  isSample: boolean;
  primaryPhoto: {
    publicId: string;
    altText: string;
    focalX: number;
    focalY: number;
  } | null;
  sire: { id: string; slug: string; name: string; coatColor: string } | null;
  dam: { id: string; slug: string; name: string; coatColor: string } | null;
}

export const getPublicParents = cache(async (): Promise<ParentProfileDTO[]> => {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.parents
      .filter((p) => p.isPublished && !p.deletedAt)
      .map((p) => {
        const asset = p.primaryPhotoId
          ? store.mediaAssets.find((m) => m.id === p.primaryPhotoId)
          : undefined;
        return {
          ...p,
          primaryPhoto: asset
            ? {
                publicId: asset.publicId,
                altText: asset.altText,
                focalX: asset.focalX,
                focalY: asset.focalY,
                isRealInventoryPhoto: asset.isRealInventoryPhoto,
              }
            : null,
          clearances: store.healthClearances.filter((c) => c.parentId === p.id && c.isPublic),
        };
      });
  }

  return cachedServerRead(
    "public:parents",
    { ttlMs: 45_000, tags: ["parents", "media"] },
    async () => {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        const rows = await db
          .select()
          .from(schema.parents)
          .where(and(eq(schema.parents.isPublished, true), isNull(schema.parents.deletedAt)))
          .orderBy(desc(schema.parents.isActive), schema.parents.name);

        if (rows.length === 0) return [];

        const parentIds = rows.map((r) => r.id);
        const photoIds = rows
          .map((r) => r.primaryPhotoId)
          .filter((id): id is string => Boolean(id));

        const [clearances, assets] = await Promise.all([
          db
            .select()
            .from(schema.healthClearances)
            .where(
              and(
                inArray(schema.healthClearances.parentId, parentIds),
                eq(schema.healthClearances.isPublic, true)
              )
            )
            .orderBy(desc(schema.healthClearances.testedDate)),
          photoIds.length > 0
            ? db.select().from(schema.mediaAssets).where(inArray(schema.mediaAssets.id, photoIds))
            : [],
        ]);

        const assetMap = new Map(assets.map((a) => [a.id, a]));
        return rows.map((p) => {
          const asset = p.primaryPhotoId ? assetMap.get(p.primaryPhotoId) : undefined;
          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            registeredName: p.registeredName,
            sex: p.sex,
            dob: p.dob,
            coatType: p.coatType,
            coatColor: p.coatColor,
            weightLbs: p.weightLbs,
            akcNumber: p.akcNumber,
            titles: p.titles,
            bio: p.bio,
            isActive: p.isActive,
            isPublished: p.isPublished,
            isSample: p.isSample,
            primaryPhoto: asset
              ? {
                  publicId: asset.publicId,
                  altText: asset.altText,
                  focalX: asset.focalX,
                  focalY: asset.focalY,
                  isRealInventoryPhoto: asset.isRealInventoryPhoto,
                }
              : null,
            clearances: clearances.filter((c) => c.parentId === p.id),
          };
        });
      } catch (err) {
        logger.error("db.public_parents_query_failed", {
          hint: "Run npm run db:migrate if tables do not exist yet, or verify DATABASE_URL.",
          error: err instanceof Error ? err.message : "unknown",
        });
        if (process.env.APP_ENV === "production") throw err;
        return [];
      }
    }
  );
});

export async function getParentBySlug(slug: string): Promise<ParentProfileDTO | null> {
  const all = await getPublicParents();
  return all.find((p) => p.slug === slug) ?? null;
}

export const getPublicUpcomingLitters = cache(async (): Promise<UpcomingLitterDTO[]> => {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.litters
      .filter(
        (l) =>
          l.isPublished &&
          (l.status === "planned" || l.status === "expecting" || l.status === "born")
      )
      .map((l) => {
        const sire = l.sireId ? store.parents.find((p) => p.id === l.sireId) : null;
        const dam = l.damId ? store.parents.find((p) => p.id === l.damId) : null;
        const asset = l.primaryPhotoId
          ? store.mediaAssets.find((m) => m.id === l.primaryPhotoId)
          : null;
        return {
          id: l.id,
          slug: l.slug,
          name: l.name,
          status: l.status,
          whelpDate: l.whelpDate,
          expectedWhelpDate: l.expectedWhelpDate,
          expectedGoHomeDate: l.expectedGoHomeDate,
          expectedCoatTypes: l.expectedCoatTypes,
          expectedColors: l.expectedColors,
          waitlistOpen: l.waitlistOpen,
          notes: l.notes,
          isSample: l.isSample,
          primaryPhoto: asset
            ? {
                publicId: asset.publicId,
                altText: asset.altText,
                focalX: asset.focalX,
                focalY: asset.focalY,
              }
            : null,
          sire: sire
            ? { id: sire.id, slug: sire.slug, name: sire.name, coatColor: sire.coatColor }
            : null,
          dam: dam
            ? { id: dam.id, slug: dam.slug, name: dam.name, coatColor: dam.coatColor }
            : null,
        };
      });
  }

  return cachedServerRead(
    "public:upcoming-litters",
    { ttlMs: 45_000, tags: ["litters", "parents", "media"] },
    async () => {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        const rows = await db
          .select({ litter: schema.litters, asset: schema.mediaAssets })
          .from(schema.litters)
          .leftJoin(schema.mediaAssets, eq(schema.litters.primaryPhotoId, schema.mediaAssets.id))
          .where(
            and(
              eq(schema.litters.isPublished, true),
              inArray(schema.litters.status, ["planned", "expecting", "born"])
            )
          )
          .orderBy(schema.litters.expectedWhelpDate);

        if (rows.length === 0) return [];
        const parentIds = Array.from(
          new Set(
            rows
              .flatMap((r) => [r.litter.sireId, r.litter.damId])
              .filter((x): x is string => Boolean(x))
          )
        );
        const parentRows =
          parentIds.length > 0
            ? await db
                .select({
                  id: schema.parents.id,
                  slug: schema.parents.slug,
                  name: schema.parents.name,
                  coatColor: schema.parents.coatColor,
                })
                .from(schema.parents)
                .where(inArray(schema.parents.id, parentIds))
            : [];
        const parentMap = new Map(parentRows.map((p) => [p.id, p]));

        return rows.map(({ litter: l, asset }) => {
          const sire = l.sireId ? parentMap.get(l.sireId) : undefined;
          const dam = l.damId ? parentMap.get(l.damId) : undefined;
          return {
            id: l.id,
            slug: l.slug,
            name: l.name,
            status: l.status,
            whelpDate: l.whelpDate,
            expectedWhelpDate: l.expectedWhelpDate,
            expectedGoHomeDate: l.expectedGoHomeDate,
            expectedCoatTypes: l.expectedCoatTypes,
            expectedColors: l.expectedColors,
            waitlistOpen: l.waitlistOpen,
            notes: l.notes,
            isSample: l.isSample,
            primaryPhoto: asset
              ? {
                  publicId: asset.publicId,
                  altText: asset.altText,
                  focalX: asset.focalX,
                  focalY: asset.focalY,
                }
              : null,
            sire: sire
              ? { id: sire.id, slug: sire.slug, name: sire.name, coatColor: sire.coatColor }
              : null,
            dam: dam
              ? { id: dam.id, slug: dam.slug, name: dam.name, coatColor: dam.coatColor }
              : null,
          };
        });
      } catch (err) {
        logger.error("db.public_litters_query_failed", {
          hint: "Run npm run db:migrate if tables do not exist yet, or verify DATABASE_URL.",
          error: err instanceof Error ? err.message : "unknown",
        });
        if (process.env.APP_ENV === "production") throw err;
        return [];
      }
    }
  );
});
