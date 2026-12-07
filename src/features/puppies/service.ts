import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { ensureDatabaseInitialized } from "@/lib/db/bootstrap";
import { getLocalStore } from "@/lib/db/local-store";
import type { WeightLogEntry } from "@/lib/db/schema";
import { cachedServerRead } from "@/lib/cache";
import { logger } from "@/lib/logger";

export interface PuppyPhotoView {
  id: string;
  mediaAssetId: string;
  publicId: string;
  altText: string;
  caption: string | null;
  focalX: number;
  focalY: number;
  width: number | null;
  height: number | null;
  isPrimary: boolean;
  sortOrder: number;
  isRealInventoryPhoto: boolean;
}

export interface PuppyCardDTO {
  id: string;
  slug: string;
  name: string;
  sex: "male" | "female";
  dob: string;
  ageWeeks: number | null;
  coatType: "smooth" | "long";
  coatColor: string;
  markings: string | null;
  status: "upcoming" | "available" | "reserved" | "placed" | "archived";
  feeEnabled: boolean;
  placementFeeCents: number | null;
  depositCents: number | null;
  isPublished: boolean;
  isSample: boolean;
  litterId: string | null;
  litterName: string | null;
  primaryPhoto: PuppyPhotoView | null;
  updatedAt: Date;
}

export interface PuppyParentSummary {
  id: string;
  slug: string;
  name: string;
  registeredName: string | null;
  coatColor: string;
  coatType: string;
  weightLbs: number | null;
  titles: string | null;
  primaryPhotoPublicId: string | null;
}

export interface PuppyDetailDTO extends PuppyCardDTO {
  currentWeightOz: number | null;
  expectedAdultWeightMinLbs: number | null;
  expectedAdultWeightMaxLbs: number | null;
  weightLog: WeightLogEntry[];
  personalityNotes: string | null;
  microchipNumber: string | null;
  goHomeReadyDate: string | null;
  sire: PuppyParentSummary | null;
  dam: PuppyParentSummary | null;
  photos: PuppyPhotoView[];
  healthRecords: {
    id: string;
    recordType: string;
    title: string;
    recordDate: string;
    nextDueDate: string | null;
    veterinarian: string | null;
    notes: string | null;
    isPublicSummary: boolean;
  }[];
  publicDocuments: {
    id: string;
    title: string;
    category: string;
    publicId: string;
  }[];
}

export async function getPublicPuppies(opts?: {
  statuses?: ("upcoming" | "available" | "reserved" | "placed")[];
}): Promise<{ puppies: PuppyCardDTO[]; lastUpdated: Date }> {
  const allowedStatuses = opts?.statuses ?? ["available", "reserved", "placed"];

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const filtered = store.puppies
      .filter(
        (p) => p.isPublished && !p.deletedAt && allowedStatuses.includes(p.status as "available")
      )
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    const cards: PuppyCardDTO[] = filtered.map((p) => {
      const photos = store.puppyPhotos
        .filter((pp) => pp.puppyId === p.id)
        .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);
      const firstPhoto = photos[0];
      const asset = firstPhoto
        ? store.mediaAssets.find((m) => m.id === firstPhoto.mediaAssetId)
        : undefined;
      const litter = p.litterId ? store.litters.find((l) => l.id === p.litterId) : undefined;

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        sex: p.sex,
        dob: p.dob,
        ageWeeks: p.ageWeeks ?? null,
        coatType: p.coatType,
        coatColor: p.coatColor,
        markings: p.markings,
        status: p.status,
        feeEnabled: p.feeEnabled,
        placementFeeCents: p.feeEnabled ? p.placementFeeCents : null,
        depositCents: p.depositCents,
        isPublished: p.isPublished,
        isSample: p.isSample,
        litterId: p.litterId,
        litterName: litter?.name ?? null,
        primaryPhoto:
          firstPhoto && asset
            ? {
                id: firstPhoto.id,
                mediaAssetId: asset.id,
                publicId: asset.publicId,
                altText: asset.altText,
                caption: asset.caption,
                focalX: asset.focalX,
                focalY: asset.focalY,
                width: asset.width,
                height: asset.height,
                isPrimary: firstPhoto.isPrimary,
                sortOrder: firstPhoto.sortOrder,
                isRealInventoryPhoto: asset.isRealInventoryPhoto,
              }
            : null,
        updatedAt: p.updatedAt,
      };
    });

    const lastUpdated = cards.length > 0 ? cards[0]!.updatedAt : store.settings.updatedAt;
    return { puppies: cards, lastUpdated };
  }

  const cacheKey = `public:puppies:${[...allowedStatuses].sort().join(",")}`;
  return cachedServerRead(
    cacheKey,
    { ttlMs: 45_000, tags: ["puppies", "litters", "media"] },
    async () => {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        const rows = await db
          .select()
          .from(schema.puppies)
          .where(
            and(
              eq(schema.puppies.isPublished, true),
              isNull(schema.puppies.deletedAt),
              inArray(schema.puppies.status, allowedStatuses)
            )
          )
          .orderBy(desc(schema.puppies.updatedAt));

        if (rows.length === 0) {
          return { puppies: [], lastUpdated: new Date() };
        }

        const puppyIds = rows.map((r) => r.id);
        const litterIds = rows.map((r) => r.litterId).filter((id): id is string => Boolean(id));

        // Run photo and litter queries in parallel (saves 1 full Atlantic RTT)
        const [photoRows, litterRows] = await Promise.all([
          db
            .select({
              photo: schema.puppyPhotos,
              asset: schema.mediaAssets,
            })
            .from(schema.puppyPhotos)
            .innerJoin(
              schema.mediaAssets,
              eq(schema.puppyPhotos.mediaAssetId, schema.mediaAssets.id)
            )
            .where(inArray(schema.puppyPhotos.puppyId, puppyIds))
            .orderBy(desc(schema.puppyPhotos.isPrimary), asc(schema.puppyPhotos.sortOrder)),
          litterIds.length > 0
            ? db.select().from(schema.litters).where(inArray(schema.litters.id, litterIds))
            : [],
        ]);
        const litterMap = new Map(litterRows.map((l) => [l.id, l.name]));

        const primaryByPuppy = new Map<string, PuppyPhotoView>();
        for (const row of photoRows) {
          if (!primaryByPuppy.has(row.photo.puppyId)) {
            primaryByPuppy.set(row.photo.puppyId, {
              id: row.photo.id,
              mediaAssetId: row.asset.id,
              publicId: row.asset.publicId,
              altText: row.asset.altText,
              caption: row.asset.caption,
              focalX: row.asset.focalX,
              focalY: row.asset.focalY,
              width: row.asset.width,
              height: row.asset.height,
              isPrimary: row.photo.isPrimary,
              sortOrder: row.photo.sortOrder,
              isRealInventoryPhoto: row.asset.isRealInventoryPhoto,
            });
          }
        }

        const cards: PuppyCardDTO[] = rows.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          sex: p.sex,
          dob: p.dob,
          ageWeeks: p.ageWeeks ?? null,
          coatType: p.coatType,
          coatColor: p.coatColor,
          markings: p.markings,
          status: p.status,
          feeEnabled: p.feeEnabled,
          placementFeeCents: p.feeEnabled ? p.placementFeeCents : null,
          depositCents: p.depositCents,
          isPublished: p.isPublished,
          isSample: p.isSample,
          litterId: p.litterId,
          litterName: p.litterId ? (litterMap.get(p.litterId) ?? null) : null,
          primaryPhoto: primaryByPuppy.get(p.id) ?? null,
          updatedAt: p.updatedAt,
        }));

        return { puppies: cards, lastUpdated: cards[0]!.updatedAt };
      } catch (err) {
        logger.error("db.public_puppies_query_failed", {
          hint: "Run npm run db:migrate if tables do not exist yet, or verify DATABASE_URL.",
          error: err instanceof Error ? err.message : "unknown",
        });
        if (process.env.APP_ENV === "production") throw err;
        return { puppies: [], lastUpdated: new Date() };
      }
    }
  );
}

export async function getPuppyBySlug(
  slug: string,
  includeDrafts = false
): Promise<PuppyDetailDTO | null> {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const p = store.puppies.find(
      (x) => x.slug === slug && !x.deletedAt && (includeDrafts || x.isPublished)
    );
    if (!p) return null;

    const photos: PuppyPhotoView[] = store.puppyPhotos
      .filter((pp) => pp.puppyId === p.id)
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
      .map((pp) => {
        const asset = store.mediaAssets.find((m) => m.id === pp.mediaAssetId);
        if (!asset) return null;
        return {
          id: pp.id,
          mediaAssetId: asset.id,
          publicId: asset.publicId,
          altText: asset.altText,
          caption: asset.caption,
          focalX: asset.focalX,
          focalY: asset.focalY,
          width: asset.width,
          height: asset.height,
          isPrimary: pp.isPrimary,
          sortOrder: pp.sortOrder,
          isRealInventoryPhoto: asset.isRealInventoryPhoto,
        };
      })
      .filter((x): x is PuppyPhotoView => Boolean(x));

    const sire = p.sireId ? store.parents.find((par) => par.id === p.sireId) : null;
    const dam = p.damId ? store.parents.find((par) => par.id === p.damId) : null;
    const litter = p.litterId ? store.litters.find((l) => l.id === p.litterId) : null;
    const healthRecords = store.healthRecords
      .filter((hr) => hr.puppyId === p.id && (includeDrafts || hr.isPublicSummary))
      .sort((a, b) => b.recordDate.localeCompare(a.recordDate));
    const publicDocuments = store.documents
      .filter((d) => d.puppyId === p.id && d.isPublic)
      .map((d) => {
        const asset = store.mediaAssets.find((m) => m.id === d.mediaAssetId);
        return asset
          ? { id: d.id, title: d.title, category: String(d.category), publicId: asset.publicId }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const sirePhoto = sire?.primaryPhotoId
      ? store.mediaAssets.find((m) => m.id === sire.primaryPhotoId)
      : null;
    const damPhoto = dam?.primaryPhotoId
      ? store.mediaAssets.find((m) => m.id === dam.primaryPhotoId)
      : null;

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      sex: p.sex,
      dob: p.dob,
      ageWeeks: p.ageWeeks ?? null,
      coatType: p.coatType,
      coatColor: p.coatColor,
      markings: p.markings,
      status: p.status,
      feeEnabled: p.feeEnabled,
      placementFeeCents: p.feeEnabled ? p.placementFeeCents : null,
      depositCents: p.depositCents,
      isPublished: p.isPublished,
      isSample: p.isSample,
      litterId: p.litterId,
      litterName: litter?.name ?? null,
      primaryPhoto: photos[0] ?? null,
      updatedAt: p.updatedAt,
      currentWeightOz: p.currentWeightOz,
      expectedAdultWeightMinLbs: p.expectedAdultWeightMinLbs,
      expectedAdultWeightMaxLbs: p.expectedAdultWeightMaxLbs,
      weightLog: p.weightLog,
      personalityNotes: p.personalityNotes,
      microchipNumber: p.microchipNumber,
      goHomeReadyDate: p.goHomeReadyDate,
      sire: sire
        ? {
            id: sire.id,
            slug: sire.slug,
            name: sire.name,
            registeredName: sire.registeredName,
            coatColor: sire.coatColor,
            coatType: sire.coatType,
            weightLbs: sire.weightLbs,
            titles: sire.titles,
            primaryPhotoPublicId: sirePhoto?.publicId ?? null,
          }
        : null,
      dam: dam
        ? {
            id: dam.id,
            slug: dam.slug,
            name: dam.name,
            registeredName: dam.registeredName,
            coatColor: dam.coatColor,
            coatType: dam.coatType,
            weightLbs: dam.weightLbs,
            titles: dam.titles,
            primaryPhotoPublicId: damPhoto?.publicId ?? null,
          }
        : null,
      photos,
      healthRecords,
      publicDocuments,
    };
  }

  const fetchPuppyDetail = async (): Promise<PuppyDetailDTO | null> => {
    const db = getDb();
    const conditions = [eq(schema.puppies.slug, slug), isNull(schema.puppies.deletedAt)];
    if (!includeDrafts) conditions.push(eq(schema.puppies.isPublished, true));

    const [p] = await db
      .select()
      .from(schema.puppies)
      .where(and(...conditions))
      .limit(1);
    if (!p) return null;

    const [photoRows, sireRow, damRow, litter, records, docs] = await Promise.all([
      db
        .select({ photo: schema.puppyPhotos, asset: schema.mediaAssets })
        .from(schema.puppyPhotos)
        .innerJoin(schema.mediaAssets, eq(schema.puppyPhotos.mediaAssetId, schema.mediaAssets.id))
        .where(eq(schema.puppyPhotos.puppyId, p.id))
        .orderBy(desc(schema.puppyPhotos.isPrimary), asc(schema.puppyPhotos.sortOrder)),
      p.sireId
        ? db
            .select({ parent: schema.parents, asset: schema.mediaAssets })
            .from(schema.parents)
            .leftJoin(schema.mediaAssets, eq(schema.parents.primaryPhotoId, schema.mediaAssets.id))
            .where(eq(schema.parents.id, p.sireId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : null,
      p.damId
        ? db
            .select({ parent: schema.parents, asset: schema.mediaAssets })
            .from(schema.parents)
            .leftJoin(schema.mediaAssets, eq(schema.parents.primaryPhotoId, schema.mediaAssets.id))
            .where(eq(schema.parents.id, p.damId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : null,
      p.litterId ? db.query.litters.findFirst({ where: eq(schema.litters.id, p.litterId) }) : null,
      db
        .select()
        .from(schema.healthRecords)
        .where(
          includeDrafts
            ? eq(schema.healthRecords.puppyId, p.id)
            : and(
                eq(schema.healthRecords.puppyId, p.id),
                eq(schema.healthRecords.isPublicSummary, true)
              )
        )
        .orderBy(desc(schema.healthRecords.recordDate)),
      db
        .select({ doc: schema.documents, asset: schema.mediaAssets })
        .from(schema.documents)
        .innerJoin(schema.mediaAssets, eq(schema.documents.mediaAssetId, schema.mediaAssets.id))
        .where(and(eq(schema.documents.puppyId, p.id), eq(schema.documents.isPublic, true))),
    ]);

    const photos: PuppyPhotoView[] = photoRows.map((r) => ({
      id: r.photo.id,
      mediaAssetId: r.asset.id,
      publicId: r.asset.publicId,
      altText: r.asset.altText,
      caption: r.asset.caption,
      focalX: r.asset.focalX,
      focalY: r.asset.focalY,
      width: r.asset.width,
      height: r.asset.height,
      isPrimary: r.photo.isPrimary,
      sortOrder: r.photo.sortOrder,
      isRealInventoryPhoto: r.asset.isRealInventoryPhoto,
    }));

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      sex: p.sex,
      dob: p.dob,
      ageWeeks: p.ageWeeks ?? null,
      coatType: p.coatType,
      coatColor: p.coatColor,
      markings: p.markings,
      status: p.status,
      feeEnabled: p.feeEnabled,
      placementFeeCents: p.feeEnabled ? p.placementFeeCents : null,
      depositCents: p.depositCents,
      isPublished: p.isPublished,
      isSample: p.isSample,
      litterId: p.litterId,
      litterName: litter?.name ?? null,
      primaryPhoto: photos[0] ?? null,
      updatedAt: p.updatedAt,
      currentWeightOz: p.currentWeightOz,
      expectedAdultWeightMinLbs: p.expectedAdultWeightMinLbs,
      expectedAdultWeightMaxLbs: p.expectedAdultWeightMaxLbs,
      weightLog: p.weightLog,
      personalityNotes: p.personalityNotes,
      microchipNumber: p.microchipNumber,
      goHomeReadyDate: p.goHomeReadyDate,
      sire: sireRow
        ? {
            id: sireRow.parent.id,
            slug: sireRow.parent.slug,
            name: sireRow.parent.name,
            registeredName: sireRow.parent.registeredName,
            coatColor: sireRow.parent.coatColor,
            coatType: sireRow.parent.coatType,
            weightLbs: sireRow.parent.weightLbs,
            titles: sireRow.parent.titles,
            primaryPhotoPublicId: sireRow.asset?.publicId ?? null,
          }
        : null,
      dam: damRow
        ? {
            id: damRow.parent.id,
            slug: damRow.parent.slug,
            name: damRow.parent.name,
            registeredName: damRow.parent.registeredName,
            coatColor: damRow.parent.coatColor,
            coatType: damRow.parent.coatType,
            weightLbs: damRow.parent.weightLbs,
            titles: damRow.parent.titles,
            primaryPhotoPublicId: damRow.asset?.publicId ?? null,
          }
        : null,
      photos,
      healthRecords: records,
      publicDocuments: docs.map((d) => ({
        id: d.doc.id,
        title: d.doc.title,
        category: d.doc.category,
        publicId: d.asset.publicId,
      })),
    };
  };

  if (includeDrafts) {
    return fetchPuppyDetail();
  }

  return cachedServerRead(
    `public:puppy:${slug}`,
    { ttlMs: 45_000, tags: ["puppies", "parents", "litters", "media"] },
    fetchPuppyDetail
  );
}

/**
 * Checks if a Cloudinary public_id or perceptual_hash is already attached to another puppy profile.
 * Enforces hard photography rule: NEVER reuse the same photo across multiple puppy profiles.
 */
export async function detectDuplicatePuppyPhoto(params: {
  publicId: string;
  perceptualHash?: string | null;
  excludePuppyId?: string;
}): Promise<{ duplicate: boolean; existingPuppyName?: string; reason?: string }> {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    for (const pp of store.puppyPhotos) {
      if (params.excludePuppyId && pp.puppyId === params.excludePuppyId) continue;
      const asset = store.mediaAssets.find((m) => m.id === pp.mediaAssetId);
      if (!asset) continue;
      if (asset.publicId === params.publicId) {
        const puppy = store.puppies.find((p) => p.id === pp.puppyId);
        return {
          duplicate: true,
          existingPuppyName: puppy?.name,
          reason: "This Cloudinary photo is already assigned to another puppy profile.",
        };
      }
      if (
        params.perceptualHash &&
        asset.perceptualHash &&
        asset.perceptualHash === params.perceptualHash
      ) {
        const puppy = store.puppies.find((p) => p.id === pp.puppyId);
        return {
          duplicate: true,
          existingPuppyName: puppy?.name,
          reason: "A visually identical photo already exists on another puppy profile.",
        };
      }
    }
    return { duplicate: false };
  }

  const db = getDb();
  const baseQuery = db
    .select({
      puppyId: schema.puppyPhotos.puppyId,
      puppyName: schema.puppies.name,
      publicId: schema.mediaAssets.publicId,
      perceptualHash: schema.mediaAssets.perceptualHash,
    })
    .from(schema.puppyPhotos)
    .innerJoin(schema.mediaAssets, eq(schema.puppyPhotos.mediaAssetId, schema.mediaAssets.id))
    .innerJoin(schema.puppies, eq(schema.puppyPhotos.puppyId, schema.puppies.id))
    .where(
      params.excludePuppyId ? ne(schema.puppyPhotos.puppyId, params.excludePuppyId) : undefined
    );

  const existing = await baseQuery;
  for (const row of existing) {
    if (row.publicId === params.publicId) {
      return {
        duplicate: true,
        existingPuppyName: row.puppyName,
        reason: "This Cloudinary photo is already assigned to another puppy profile.",
      };
    }
    if (
      params.perceptualHash &&
      row.perceptualHash &&
      row.perceptualHash === params.perceptualHash
    ) {
      return {
        duplicate: true,
        existingPuppyName: row.puppyName,
        reason: "A visually identical photo already exists on another puppy profile.",
      };
    }
  }
  return { duplicate: false };
}

export async function getAllAdminPuppies(includeDeleted = false): Promise<PuppyCardDTO[]> {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    return store.puppies
      .filter((p) => includeDeleted || !p.deletedAt)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((p) => {
        const pp = store.puppyPhotos
          .filter((x) => x.puppyId === p.id)
          .sort(
            (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder
          )[0];
        const asset = pp ? store.mediaAssets.find((m) => m.id === pp.mediaAssetId) : undefined;
        const litter = p.litterId ? store.litters.find((l) => l.id === p.litterId) : undefined;
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          sex: p.sex,
          dob: p.dob,
          ageWeeks: p.ageWeeks ?? null,
          coatType: p.coatType,
          coatColor: p.coatColor,
          markings: p.markings,
          status: p.status,
          feeEnabled: p.feeEnabled,
          placementFeeCents: p.placementFeeCents,
          depositCents: p.depositCents,
          isPublished: p.isPublished,
          isSample: p.isSample,
          litterId: p.litterId,
          litterName: litter?.name ?? null,
          primaryPhoto:
            pp && asset
              ? {
                  id: pp.id,
                  mediaAssetId: asset.id,
                  publicId: asset.publicId,
                  altText: asset.altText,
                  caption: asset.caption,
                  focalX: asset.focalX,
                  focalY: asset.focalY,
                  width: asset.width,
                  height: asset.height,
                  isPrimary: pp.isPrimary,
                  sortOrder: pp.sortOrder,
                  isRealInventoryPhoto: asset.isRealInventoryPhoto,
                }
              : null,
          updatedAt: p.updatedAt,
        };
      });
  }

  return cachedServerRead(
    `admin:puppies:${includeDeleted ? "all" : "active"}`,
    { ttlMs: 25_000, tags: ["puppies", "litters", "media"] },
    async () => {
      const db = getDb();
      const [rows, litters] = await Promise.all([
        db
          .select()
          .from(schema.puppies)
          .where(includeDeleted ? undefined : isNull(schema.puppies.deletedAt))
          .orderBy(desc(schema.puppies.updatedAt)),
        db.select({ id: schema.litters.id, name: schema.litters.name }).from(schema.litters),
      ]);

      const puppyIds = rows.map((r) => r.id);
      const photoRows =
        puppyIds.length > 0
          ? await db
              .select({ photo: schema.puppyPhotos, asset: schema.mediaAssets })
              .from(schema.puppyPhotos)
              .innerJoin(
                schema.mediaAssets,
                eq(schema.puppyPhotos.mediaAssetId, schema.mediaAssets.id)
              )
              .where(inArray(schema.puppyPhotos.puppyId, puppyIds))
              .orderBy(desc(schema.puppyPhotos.isPrimary), asc(schema.puppyPhotos.sortOrder))
          : [];

      const litterMap = new Map(litters.map((l) => [l.id, l.name]));

      const primaryByPuppy = new Map<string, PuppyPhotoView>();
      for (const row of photoRows) {
        if (!primaryByPuppy.has(row.photo.puppyId)) {
          primaryByPuppy.set(row.photo.puppyId, {
            id: row.photo.id,
            mediaAssetId: row.asset.id,
            publicId: row.asset.publicId,
            altText: row.asset.altText,
            caption: row.asset.caption,
            focalX: row.asset.focalX,
            focalY: row.asset.focalY,
            width: row.asset.width,
            height: row.asset.height,
            isPrimary: row.photo.isPrimary,
            sortOrder: row.photo.sortOrder,
            isRealInventoryPhoto: row.asset.isRealInventoryPhoto,
          });
        }
      }

      return rows.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        sex: p.sex,
        dob: p.dob,
        ageWeeks: p.ageWeeks ?? null,
        coatType: p.coatType,
        coatColor: p.coatColor,
        markings: p.markings,
        status: p.status,
        feeEnabled: p.feeEnabled,
        placementFeeCents: p.placementFeeCents,
        depositCents: p.depositCents,
        isPublished: p.isPublished,
        isSample: p.isSample,
        litterId: p.litterId,
        litterName: p.litterId ? (litterMap.get(p.litterId) ?? null) : null,
        primaryPhoto: primaryByPuppy.get(p.id) ?? null,
        updatedAt: p.updatedAt,
      }));
    }
  );
}
