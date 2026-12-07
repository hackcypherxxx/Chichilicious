"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { requireAdminApiSession } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import {
  puppyFormSchema,
  parentFormSchema,
  litterFormSchema,
  healthRecordSchema,
  healthClearanceSchema,
  placementFormSchema,
  testimonialFormSchema,
  mediaUploadConfirmSchema,
  siteSettingsFormSchema,
  applicationStatusSchema,
  puppyStatusSchema,
  adminClientEmailSchema,
} from "@/lib/validation/schemas";
import { detectDuplicatePuppyPhoto } from "@/features/puppies/service";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { recordAuditLog } from "./audit";
import { renderApplicationStatusEmail, renderBrandedCustomEmail } from "@/lib/brevo/templates";
import { sendAndLogTransactionalEmail } from "@/lib/brevo/service";
import { getSiteSettings } from "@/features/site/service";
import { getSiteUrl } from "@/lib/site-url";
import { invalidateAllAppCaches } from "@/lib/cache";
import { logger } from "@/lib/logger";
import { computeDobFromWeeks, slugify } from "@/lib/utils";

function revalidatePublicSite(puppySlug?: string) {
  invalidateAllAppCaches();
  revalidatePath("/");
  revalidatePath("/puppies");
  revalidatePath("/parents");
  revalidatePath("/upcoming-litters");
  revalidatePath("/family-experiences");
  revalidatePath("/health-standards");
  revalidatePath("/placement-process");
  if (puppySlug) revalidatePath(`/puppies/${puppySlug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/puppies");
  revalidatePath("/admin/parents");
  revalidatePath("/admin/litters");
}

// =============================================================================
// PUPPIES CRUD + STATUS + DUPLICATE + SOFT DELETE / RESTORE
// =============================================================================

export async function upsertPuppyAction(input: { id?: string; data: unknown }) {
  const admin = await requireAdminApiSession();
  const parsed = puppyFormSchema.safeParse(input.data);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Validation failed.",
    };
  }
  const d = parsed.data;
  const generatedSlug = d.slug || `${slugify(d.name)}-${Math.floor(1000 + Math.random() * 9000)}`;
  const effectiveFee = d.feeEnabled ? (d.placementFeeCents ?? null) : null;
  const internalDob = d.dob || computeDobFromWeeks(d.ageWeeks ?? 10);

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const now = new Date();
    if (input.id) {
      const existing = store.puppies.find((p) => p.id === input.id);
      if (!existing) return { ok: false as const, error: "Puppy not found." };
      const prev = {
        status: existing.status,
        isPublished: existing.isPublished,
        fee: existing.placementFeeCents,
      };
      Object.assign(existing, {
        name: d.name,
        slug: d.slug || existing.slug,
        sex: d.sex,
        dob: internalDob,
        ...(d.ageWeeks !== undefined ? { ageWeeks: d.ageWeeks } : {}),
        coatType: d.coatType,
        coatColor: d.coatColor,
        markings: d.markings || null,
        litterId: d.litterId || null,
        sireId: d.sireId || null,
        damId: d.damId || null,
        currentWeightOz: d.currentWeightOz ?? null,
        expectedAdultWeightMinLbs: d.expectedAdultWeightMinLbs ?? null,
        expectedAdultWeightMaxLbs: d.expectedAdultWeightMaxLbs ?? null,
        weightLog: d.weightLog,
        personalityNotes: d.personalityNotes || null,
        status: d.status,
        isPublished: d.isPublished,
        feeEnabled: d.feeEnabled,
        placementFeeCents: effectiveFee,
        depositCents: d.depositCents ?? null,
        microchipNumber: d.microchipNumber || null,
        goHomeReadyDate: d.goHomeReadyDate || null,
        ...(d.aiDraftMetadata !== undefined ? { aiDraftMetadata: d.aiDraftMetadata } : {}),
        updatedAt: now,
      });
      await recordAuditLog({
        actor: admin,
        action: "puppy.update",
        entityType: "puppy",
        entityId: existing.id,
        previousValues: prev,
        newValues: {
          status: existing.status,
          isPublished: existing.isPublished,
          fee: existing.placementFeeCents,
        },
      });
      revalidatePublicSite(existing.slug);
      return { ok: true as const, id: existing.id, slug: existing.slug };
    } else {
      const id = crypto.randomUUID();
      store.puppies.unshift({
        id,
        slug: generatedSlug,
        name: d.name,
        litterId: d.litterId || null,
        sireId: d.sireId || null,
        damId: d.damId || null,
        sex: d.sex,
        dob: internalDob,
        ...(d.ageWeeks !== undefined ? { ageWeeks: d.ageWeeks } : {}),
        coatType: d.coatType,
        coatColor: d.coatColor,
        markings: d.markings || null,
        currentWeightOz: d.currentWeightOz ?? null,
        expectedAdultWeightMinLbs: d.expectedAdultWeightMinLbs ?? null,
        expectedAdultWeightMaxLbs: d.expectedAdultWeightMaxLbs ?? null,
        weightLog: d.weightLog,
        personalityNotes: d.personalityNotes || null,
        status: d.status,
        isPublished: d.isPublished,
        feeEnabled: d.feeEnabled,
        placementFeeCents: effectiveFee,
        depositCents: d.depositCents ?? null,
        microchipNumber: d.microchipNumber || null,
        goHomeReadyDate: d.goHomeReadyDate || null,
        videoAssetId: null,
        aiDraftMetadata: d.aiDraftMetadata ?? null,
        isSample: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      });
      await recordAuditLog({
        actor: admin,
        action: "puppy.create",
        entityType: "puppy",
        entityId: id,
        newValues: { name: d.name, status: d.status, isPublished: d.isPublished },
      });
      revalidatePublicSite(generatedSlug);
      return { ok: true as const, id, slug: generatedSlug };
    }
  }

  const db = getDb();
  try {
    if (input.id) {
      const existing = await db.query.puppies.findFirst({ where: eq(schema.puppies.id, input.id) });
      if (!existing) return { ok: false as const, error: "Puppy not found." };

      const [updated] = await db
        .update(schema.puppies)
        .set({
          name: d.name,
          slug: d.slug || existing.slug,
          sex: d.sex,
          dob: internalDob,
          ...(d.ageWeeks !== undefined ? { ageWeeks: d.ageWeeks } : {}),
          coatType: d.coatType,
          coatColor: d.coatColor,
          markings: d.markings || null,
          litterId: d.litterId || null,
          sireId: d.sireId || null,
          damId: d.damId || null,
          currentWeightOz: d.currentWeightOz ?? null,
          expectedAdultWeightMinLbs: d.expectedAdultWeightMinLbs ?? null,
          expectedAdultWeightMaxLbs: d.expectedAdultWeightMaxLbs ?? null,
          weightLog: d.weightLog,
          personalityNotes: d.personalityNotes || null,
          status: d.status,
          isPublished: d.isPublished,
          feeEnabled: d.feeEnabled,
          placementFeeCents: effectiveFee,
          depositCents: d.depositCents ?? null,
          microchipNumber: d.microchipNumber || null,
          goHomeReadyDate: d.goHomeReadyDate || null,
          ...(d.aiDraftMetadata !== undefined ? { aiDraftMetadata: d.aiDraftMetadata } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.puppies.id, input.id))
        .returning();

      if (updated) {
        await recordAuditLog({
          actor: admin,
          action: "puppy.update",
          entityType: "puppy",
          entityId: updated.id,
          previousValues: {
            status: existing.status,
            isPublished: existing.isPublished,
            fee: existing.placementFeeCents,
          },
          newValues: {
            status: updated.status,
            isPublished: updated.isPublished,
            fee: updated.placementFeeCents,
          },
        });
        revalidatePublicSite(updated.slug);
        return { ok: true as const, id: updated.id, slug: updated.slug };
      }
      return { ok: false as const, error: "Failed to update puppy." };
    }

    const [created] = await db
      .insert(schema.puppies)
      .values({
        name: d.name,
        slug: generatedSlug,
        sex: d.sex,
        dob: internalDob,
        ageWeeks: d.ageWeeks ?? null,
        coatType: d.coatType,
        coatColor: d.coatColor,
        markings: d.markings || null,
        litterId: d.litterId || null,
        sireId: d.sireId || null,
        damId: d.damId || null,
        currentWeightOz: d.currentWeightOz ?? null,
        expectedAdultWeightMinLbs: d.expectedAdultWeightMinLbs ?? null,
        expectedAdultWeightMaxLbs: d.expectedAdultWeightMaxLbs ?? null,
        weightLog: d.weightLog,
        personalityNotes: d.personalityNotes || null,
        status: d.status,
        isPublished: d.isPublished,
        feeEnabled: d.feeEnabled,
        placementFeeCents: effectiveFee,
        depositCents: d.depositCents ?? null,
        microchipNumber: d.microchipNumber || null,
        goHomeReadyDate: d.goHomeReadyDate || null,
        aiDraftMetadata: d.aiDraftMetadata ?? null,
      })
      .returning();

    if (!created) return { ok: false as const, error: "Failed to create puppy." };
    await recordAuditLog({
      actor: admin,
      action: "puppy.create",
      entityType: "puppy",
      entityId: created.id,
      newValues: { name: created.name, status: created.status, isPublished: created.isPublished },
    });
    revalidatePublicSite(created.slug);
    return { ok: true as const, id: created.id, slug: created.slug };
  } catch (err) {
    logger.error("admin.upsert_puppy_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not save puppy profile to the database. Please try again.",
    };
  }
}

export async function updatePuppyStatusAction(input: {
  puppyId: string;
  status: string;
  isPublished?: boolean;
}) {
  const admin = await requireAdminApiSession();
  const parsedStatus = puppyStatusSchema.safeParse(input.status);
  if (!parsedStatus.success) return { ok: false as const, error: "Invalid status." };

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const p = store.puppies.find((x) => x.id === input.puppyId);
    if (!p) return { ok: false as const, error: "Puppy not found." };
    const prev = { status: p.status, isPublished: p.isPublished };
    p.status = parsedStatus.data;
    if (typeof input.isPublished === "boolean") p.isPublished = input.isPublished;
    p.updatedAt = new Date();
    await recordAuditLog({
      actor: admin,
      action: "puppy.status_change",
      entityType: "puppy",
      entityId: p.id,
      previousValues: prev,
      newValues: { status: p.status, isPublished: p.isPublished },
    });
    revalidatePublicSite(p.slug);
    return { ok: true as const };
  }

  const db = getDb();
  const existing = await db.query.puppies.findFirst({
    where: eq(schema.puppies.id, input.puppyId),
  });
  if (!existing) return { ok: false as const, error: "Puppy not found." };

  await db
    .update(schema.puppies)
    .set({
      status: parsedStatus.data,
      ...(typeof input.isPublished === "boolean" ? { isPublished: input.isPublished } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.puppies.id, input.puppyId));

  await recordAuditLog({
    actor: admin,
    action: "puppy.status_change",
    entityType: "puppy",
    entityId: existing.id,
    previousValues: { status: existing.status, isPublished: existing.isPublished },
    newValues: {
      status: parsedStatus.data,
      isPublished: input.isPublished ?? existing.isPublished,
    },
  });
  revalidatePublicSite(existing.slug);
  return { ok: true as const };
}

export async function duplicatePuppyAction(puppyId: string) {
  const admin = await requireAdminApiSession();
  // Note: duplicating intentionally does NOT duplicate photos (hard rule: never reuse puppy photos!)
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const src = store.puppies.find((p) => p.id === puppyId);
    if (!src) return { ok: false as const, error: "Puppy not found." };
    const id = crypto.randomUUID();
    const slug = `${slugify(src.name)}-copy-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    store.puppies.unshift({
      ...src,
      id,
      slug,
      name: `${src.name} (Copy)`,
      status: "upcoming",
      isPublished: false,
      microchipNumber: null,
      createdAt: now,
      updatedAt: now,
    });
    await recordAuditLog({
      actor: admin,
      action: "puppy.duplicate",
      entityType: "puppy",
      entityId: id,
      newValues: { sourceId: puppyId },
    });
    revalidatePublicSite();
    return { ok: true as const, id };
  }

  const db = getDb();
  const src = await db.query.puppies.findFirst({ where: eq(schema.puppies.id, puppyId) });
  if (!src) return { ok: false as const, error: "Puppy not found." };

  const slug = `${slugify(src.name)}-copy-${Math.floor(1000 + Math.random() * 9000)}`;
  const [created] = await db
    .insert(schema.puppies)
    .values({
      slug,
      name: `${src.name} (Copy)`,
      litterId: src.litterId,
      sireId: src.sireId,
      damId: src.damId,
      sex: src.sex,
      dob: src.dob,
      coatType: src.coatType,
      coatColor: src.coatColor,
      markings: src.markings,
      expectedAdultWeightMinLbs: src.expectedAdultWeightMinLbs,
      expectedAdultWeightMaxLbs: src.expectedAdultWeightMaxLbs,
      personalityNotes: src.personalityNotes,
      status: "upcoming",
      isPublished: false,
      feeEnabled: src.feeEnabled,
      placementFeeCents: src.feeEnabled ? src.placementFeeCents : null,
      depositCents: src.depositCents,
    })
    .returning();

  if (!created) return { ok: false as const, error: "Failed to duplicate puppy." };
  await recordAuditLog({
    actor: admin,
    action: "puppy.duplicate",
    entityType: "puppy",
    entityId: created.id,
    newValues: { sourceId: puppyId },
  });
  revalidatePublicSite();
  return { ok: true as const, id: created.id };
}

export async function archivePuppyAction(puppyId: string) {
  const admin = await requireAdminApiSession();
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const p = store.puppies.find((x) => x.id === puppyId);
    if (!p) return { ok: false as const, error: "Not found" };
    p.deletedAt = new Date();
    p.isPublished = false;
    p.status = "archived";
    await recordAuditLog({
      actor: admin,
      action: "puppy.archive",
      entityType: "puppy",
      entityId: p.id,
    });
    revalidatePublicSite(p.slug);
    return { ok: true as const };
  }
  const db = getDb();
  const [p] = await db
    .update(schema.puppies)
    .set({ deletedAt: new Date(), isPublished: false, status: "archived", updatedAt: new Date() })
    .where(eq(schema.puppies.id, puppyId))
    .returning();
  if (p) {
    await recordAuditLog({
      actor: admin,
      action: "puppy.archive",
      entityType: "puppy",
      entityId: p.id,
    });
    revalidatePublicSite(p.slug);
  }
  return { ok: true as const };
}

// =============================================================================
// PUPPY PHOTOS (Enforces NO duplicate public_id / perceptual_hash across puppies)
// =============================================================================

export async function attachPuppyPhotoAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = mediaUploadConfirmSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid photo metadata.",
    };
  }
  const d = parsed.data;
  if (!d.puppyId) return { ok: false as const, error: "Puppy ID is required." };

  const dup = await detectDuplicatePuppyPhoto({
    publicId: d.publicId,
    perceptualHash: d.perceptualHash,
    excludePuppyId: d.puppyId,
  });
  if (dup.duplicate) {
    return {
      ok: false as const,
      error: `${dup.reason}${dup.existingPuppyName ? ` (Used on ${dup.existingPuppyName})` : ""}`,
    };
  }

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const assetId = crypto.randomUUID();
    const now = new Date();
    store.mediaAssets.unshift({
      id: assetId,
      publicId: d.publicId,
      version: d.version,
      resourceType: d.resourceType,
      deliveryType: d.deliveryType,
      width: d.width ?? null,
      height: d.height ?? null,
      format: d.format,
      bytes: d.bytes,
      altText: d.altText,
      caption: d.caption || null,
      credit: d.credit || null,
      focalX: d.focalX,
      focalY: d.focalY,
      perceptualHash: d.perceptualHash || null,
      folder: d.folder,
      isRealInventoryPhoto: d.isRealInventoryPhoto,
      isSample: false,
      createdAt: now,
    });
    const existingCount = store.puppyPhotos.filter((pp) => pp.puppyId === d.puppyId).length;
    store.puppyPhotos.push({
      id: crypto.randomUUID(),
      puppyId: d.puppyId,
      mediaAssetId: assetId,
      isPrimary: existingCount === 0,
      sortOrder: existingCount,
      createdAt: now,
    });
    revalidatePublicSite();
    return { ok: true as const, assetId };
  }

  const db = getDb();
  const [asset] = await db
    .insert(schema.mediaAssets)
    .values({
      publicId: d.publicId,
      version: d.version,
      resourceType: d.resourceType,
      deliveryType: d.deliveryType,
      width: d.width ?? null,
      height: d.height ?? null,
      format: d.format,
      bytes: d.bytes,
      altText: d.altText,
      caption: d.caption || null,
      credit: d.credit || null,
      focalX: d.focalX,
      focalY: d.focalY,
      perceptualHash: d.perceptualHash || null,
      folder: d.folder,
      isRealInventoryPhoto: d.isRealInventoryPhoto,
      uploadedBy: admin.id,
    })
    .returning();

  if (!asset) return { ok: false as const, error: "Failed to save media asset." };
  const existing = await db
    .select()
    .from(schema.puppyPhotos)
    .where(eq(schema.puppyPhotos.puppyId, d.puppyId));

  await db.insert(schema.puppyPhotos).values({
    puppyId: d.puppyId,
    mediaAssetId: asset.id,
    isPrimary: existing.length === 0,
    sortOrder: existing.length,
  });

  revalidatePublicSite();
  return { ok: true as const, assetId: asset.id };
}

export async function setPrimaryPuppyPhotoAction(input: { puppyId: string; photoId: string }) {
  await requireAdminApiSession();
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    for (const pp of store.puppyPhotos) {
      if (pp.puppyId === input.puppyId) {
        pp.isPrimary = pp.id === input.photoId;
      }
    }
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  await db
    .update(schema.puppyPhotos)
    .set({ isPrimary: false, updatedAt: new Date() })
    .where(eq(schema.puppyPhotos.puppyId, input.puppyId));
  await db
    .update(schema.puppyPhotos)
    .set({ isPrimary: true, updatedAt: new Date() })
    .where(
      and(eq(schema.puppyPhotos.id, input.photoId), eq(schema.puppyPhotos.puppyId, input.puppyId))
    );
  revalidatePublicSite();
  return { ok: true as const };
}

export async function deletePuppyPhotoAction(input: { puppyId: string; photoId: string }) {
  await requireAdminApiSession();
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const idx = store.puppyPhotos.findIndex((pp) => pp.id === input.photoId);
    if (idx >= 0) {
      const [removed] = store.puppyPhotos.splice(idx, 1);
      if (removed) {
        const assetIdx = store.mediaAssets.findIndex((m) => m.id === removed.mediaAssetId);
        if (assetIdx >= 0) {
          const [asset] = store.mediaAssets.splice(assetIdx, 1);
          if (asset)
            await deleteCloudinaryAsset(asset.publicId, asset.resourceType, asset.deliveryType);
        }
      }
    }
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  const [row] = await db
    .select({ photo: schema.puppyPhotos, asset: schema.mediaAssets })
    .from(schema.puppyPhotos)
    .innerJoin(schema.mediaAssets, eq(schema.puppyPhotos.mediaAssetId, schema.mediaAssets.id))
    .where(eq(schema.puppyPhotos.id, input.photoId))
    .limit(1);

  if (row) {
    // Delete Cloudinary asset server-side before removing DB rows
    await deleteCloudinaryAsset(row.asset.publicId, row.asset.resourceType, row.asset.deliveryType);
    await db.delete(schema.puppyPhotos).where(eq(schema.puppyPhotos.id, row.photo.id));
    await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, row.asset.id));
  }
  revalidatePublicSite();
  return { ok: true as const };
}

// =============================================================================
// HEALTH RECORDS, PLACEMENTS (Transactional), PARENTS, LITTERS, APPLICATIONS
// =============================================================================

export async function addHealthRecordAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = healthRecordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid health record.",
    };
  }
  const d = parsed.data;
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    store.healthRecords.unshift({
      id: crypto.randomUUID(),
      puppyId: d.puppyId,
      recordType: d.recordType,
      title: d.title,
      recordDate: d.recordDate,
      nextDueDate: d.nextDueDate || null,
      veterinarian: d.veterinarian || null,
      notes: d.notes || null,
      documentId: null,
      isPublicSummary: d.isPublicSummary,
      createdAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "health_record.create",
      entityType: "puppy",
      entityId: d.puppyId,
    });
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  await db.insert(schema.healthRecords).values({
    puppyId: d.puppyId,
    recordType: d.recordType,
    title: d.title,
    recordDate: d.recordDate,
    nextDueDate: d.nextDueDate || null,
    veterinarian: d.veterinarian || null,
    notes: d.notes || null,
    isPublicSummary: d.isPublicSummary,
  });
  await recordAuditLog({
    actor: admin,
    action: "health_record.create",
    entityType: "puppy",
    entityId: d.puppyId,
  });
  revalidatePublicSite();
  return { ok: true as const };
}

export async function savePlacementAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = placementFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid placement details.",
    };
  }
  const d = parsed.data;
  const targetPuppyStatus =
    d.status === "completed" ? "placed" : d.status === "active" ? "reserved" : "available";

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const existing = store.placements.find(
      (pl) => pl.puppyId === d.puppyId && pl.status !== "cancelled"
    );
    const now = new Date();
    if (existing) {
      Object.assign(existing, {
        familyName: d.familyName,
        familyEmail: d.familyEmail,
        familyPhone: d.familyPhone || null,
        status: d.status,
        depositCents: d.depositCents ?? null,
        totalFeeCents: d.totalFeeCents ?? null,
        contractStatus: d.contractStatus,
        goHomeDate: d.goHomeDate || null,
        deliveryMethod: d.deliveryMethod,
        notes: d.notes || null,
        updatedAt: now,
      });
    } else {
      store.placements.unshift({
        id: crypto.randomUUID(),
        puppyId: d.puppyId,
        applicationId: d.applicationId || null,
        familyName: d.familyName,
        familyEmail: d.familyEmail,
        familyPhone: d.familyPhone || null,
        status: d.status,
        depositCents: d.depositCents ?? null,
        depositReceivedAt: d.depositCents ? now : null,
        totalFeeCents: d.totalFeeCents ?? null,
        contractStatus: d.contractStatus,
        goHomeDate: d.goHomeDate || null,
        deliveryMethod: d.deliveryMethod,
        notes: d.notes || null,
        createdAt: now,
        updatedAt: now,
      });
    }
    const puppy = store.puppies.find((p) => p.id === d.puppyId);
    if (puppy) {
      puppy.status = targetPuppyStatus;
      puppy.updatedAt = now;
    }
    await recordAuditLog({
      actor: admin,
      action: "placement.save",
      entityType: "puppy",
      entityId: d.puppyId,
      newValues: { familyName: d.familyName, status: d.status, puppyStatus: targetPuppyStatus },
    });
    revalidatePublicSite(puppy?.slug);
    return { ok: true as const };
  }

  const db = getDb();
  // Multi-step write wrapped in a transaction (reserve/place puppy + save placement + audit)
  await db.transaction(async (tx) => {
    const existing = await tx.query.placements.findFirst({
      where: eq(schema.placements.puppyId, d.puppyId),
    });

    if (existing) {
      await tx
        .update(schema.placements)
        .set({
          familyName: d.familyName,
          familyEmail: d.familyEmail,
          familyPhone: d.familyPhone || null,
          status: d.status,
          depositCents: d.depositCents ?? null,
          totalFeeCents: d.totalFeeCents ?? null,
          contractStatus: d.contractStatus,
          goHomeDate: d.goHomeDate || null,
          deliveryMethod: d.deliveryMethod,
          notes: d.notes || null,
          updatedAt: new Date(),
        })
        .where(eq(schema.placements.id, existing.id));
    } else {
      await tx.insert(schema.placements).values({
        puppyId: d.puppyId,
        applicationId: d.applicationId || null,
        familyName: d.familyName,
        familyEmail: d.familyEmail,
        familyPhone: d.familyPhone || null,
        status: d.status,
        depositCents: d.depositCents ?? null,
        depositReceivedAt: d.depositCents ? new Date() : null,
        totalFeeCents: d.totalFeeCents ?? null,
        contractStatus: d.contractStatus,
        goHomeDate: d.goHomeDate || null,
        deliveryMethod: d.deliveryMethod,
        notes: d.notes || null,
      });
    }

    await tx
      .update(schema.puppies)
      .set({ status: targetPuppyStatus, updatedAt: new Date() })
      .where(eq(schema.puppies.id, d.puppyId));

    await tx.insert(schema.auditLog).values({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "placement.save",
      entityType: "puppy",
      entityId: d.puppyId,
      newValues: { familyName: d.familyName, status: d.status, puppyStatus: targetPuppyStatus },
    });
  });

  revalidatePublicSite();
  return { ok: true as const };
}

export async function createParentAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = parentFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid parent data." };
  }
  const d = parsed.data;
  const slug = `${slugify(d.name)}-${Math.floor(100 + Math.random() * 900)}`;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const id = crypto.randomUUID();
    const now = new Date();
    store.parents.unshift({
      id,
      slug,
      name: d.name,
      registeredName: d.registeredName || null,
      sex: d.sex,
      dob: null,
      coatType: d.coatType,
      coatColor: d.coatColor,
      weightLbs: d.weightLbs ?? null,
      akcNumber: d.akcNumber || null,
      titles: d.titles || null,
      bio: d.bio || null,
      primaryPhotoId: null,
      isActive: d.isActive,
      isPublished: d.isPublished,
      isSample: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    await recordAuditLog({
      actor: admin,
      action: "parent.create",
      entityType: "parent",
      entityId: id,
    });
    revalidatePublicSite();
    return { ok: true as const, id, slug };
  }

  const db = getDb();
  try {
    const [created] = await db
      .insert(schema.parents)
      .values({
        slug,
        name: d.name,
        registeredName: d.registeredName || null,
        sex: d.sex,
        dob: null,
        coatType: d.coatType,
        coatColor: d.coatColor,
        weightLbs: d.weightLbs ?? null,
        akcNumber: d.akcNumber || null,
        titles: d.titles || null,
        bio: d.bio || null,
        isActive: d.isActive,
        isPublished: d.isPublished,
      })
      .returning();

    if (!created) return { ok: false as const, error: "Failed to create parent profile." };

    await recordAuditLog({
      actor: admin,
      action: "parent.create",
      entityType: "parent",
      entityId: created.id,
    });
    revalidatePublicSite();
    return { ok: true as const, id: created.id, slug: created.slug };
  } catch (err) {
    logger.error("admin.create_parent_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not save parent profile right now. Please try again.",
    };
  }
}

export async function updateParentAction(input: { id: string; data: unknown }) {
  const admin = await requireAdminApiSession();
  const parsed = parentFormSchema.safeParse(input.data);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid parent data." };
  }
  const d = parsed.data;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const existing = store.parents.find((p) => p.id === input.id);
    if (!existing) return { ok: false as const, error: "Parent profile not found." };
    Object.assign(existing, {
      name: d.name,
      registeredName: d.registeredName || null,
      sex: d.sex,
      coatType: d.coatType,
      coatColor: d.coatColor,
      weightLbs: d.weightLbs ?? null,
      akcNumber: d.akcNumber || null,
      titles: d.titles || null,
      bio: d.bio || null,
      isActive: d.isActive,
      isPublished: d.isPublished,
      updatedAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "parent.update",
      entityType: "parent",
      entityId: existing.id,
      newValues: { name: existing.name, isPublished: existing.isPublished },
    });
    revalidatePublicSite();
    revalidatePath(`/parents/${existing.slug}`);
    return { ok: true as const, id: existing.id, slug: existing.slug };
  }

  const db = getDb();
  try {
    const existing = await db.query.parents.findFirst({
      where: eq(schema.parents.id, input.id),
    });
    if (!existing) return { ok: false as const, error: "Parent profile not found." };

    const [updated] = await db
      .update(schema.parents)
      .set({
        name: d.name,
        registeredName: d.registeredName || null,
        sex: d.sex,
        coatType: d.coatType,
        coatColor: d.coatColor,
        weightLbs: d.weightLbs ?? null,
        akcNumber: d.akcNumber || null,
        titles: d.titles || null,
        bio: d.bio || null,
        isActive: d.isActive,
        isPublished: d.isPublished,
        updatedAt: new Date(),
      })
      .where(eq(schema.parents.id, input.id))
      .returning();

    if (!updated) return { ok: false as const, error: "Failed to update parent profile." };

    await recordAuditLog({
      actor: admin,
      action: "parent.update",
      entityType: "parent",
      entityId: updated.id,
      previousValues: { name: existing.name, isPublished: existing.isPublished },
      newValues: { name: updated.name, isPublished: updated.isPublished },
    });
    revalidatePublicSite();
    revalidatePath(`/parents/${updated.slug}`);
    return { ok: true as const, id: updated.id, slug: updated.slug };
  } catch (err) {
    logger.error("admin.update_parent_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not update parent profile right now. Please try again.",
    };
  }
}

export async function deleteParentAction(parentId: string) {
  const admin = await requireAdminApiSession();

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const idx = store.parents.findIndex((p) => p.id === parentId);
    if (idx < 0) return { ok: true as const };
    const [removed] = store.parents.splice(idx, 1);
    for (const l of store.litters) {
      if (l.sireId === parentId) l.sireId = null;
      if (l.damId === parentId) l.damId = null;
    }
    for (const p of store.puppies) {
      if (p.sireId === parentId) p.sireId = null;
      if (p.damId === parentId) p.damId = null;
    }
    store.healthClearances = store.healthClearances.filter((c) => c.parentId !== parentId);
    await recordAuditLog({
      actor: admin,
      action: "parent.delete",
      entityType: "parent",
      entityId: parentId,
      previousValues: removed ? { name: removed.name, slug: removed.slug } : undefined,
    });
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  try {
    const parent = await db.query.parents.findFirst({ where: eq(schema.parents.id, parentId) });
    if (!parent) return { ok: true as const };

    const photoId = parent.primaryPhotoId;

    // Safely detach any litters or puppies referencing this parent (FK onDelete is restrict)
    await db
      .update(schema.litters)
      .set({ sireId: null, updatedAt: new Date() })
      .where(eq(schema.litters.sireId, parentId));
    await db
      .update(schema.litters)
      .set({ damId: null, updatedAt: new Date() })
      .where(eq(schema.litters.damId, parentId));
    await db
      .update(schema.puppies)
      .set({ sireId: null, updatedAt: new Date() })
      .where(eq(schema.puppies.sireId, parentId));
    await db
      .update(schema.puppies)
      .set({ damId: null, updatedAt: new Date() })
      .where(eq(schema.puppies.damId, parentId));

    await db.delete(schema.healthClearances).where(eq(schema.healthClearances.parentId, parentId));
    await db.delete(schema.parents).where(eq(schema.parents.id, parentId));

    if (photoId) {
      const prevAsset = await db.query.mediaAssets.findFirst({
        where: eq(schema.mediaAssets.id, photoId),
      });
      if (prevAsset) {
        await deleteCloudinaryAsset(
          prevAsset.publicId,
          prevAsset.resourceType as "image" | "video" | "raw",
          prevAsset.deliveryType as "upload" | "authenticated" | "private"
        );
        await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
      }
    }

    await recordAuditLog({
      actor: admin,
      action: "parent.delete",
      entityType: "parent",
      entityId: parentId,
      previousValues: { name: parent.name, slug: parent.slug },
    });
    revalidatePublicSite();
    revalidatePath(`/parents/${parent.slug}`);
    return { ok: true as const };
  } catch (err) {
    logger.error("admin.delete_parent_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return { ok: false as const, error: "Could not delete parent profile right now." };
  }
}

export async function deleteHealthClearanceAction(clearanceId: string) {
  const admin = await requireAdminApiSession();

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    store.healthClearances = store.healthClearances.filter((c) => c.id !== clearanceId);
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  try {
    await db.delete(schema.healthClearances).where(eq(schema.healthClearances.id, clearanceId));
    await recordAuditLog({
      actor: admin,
      action: "clearance.delete",
      entityType: "health_clearance",
      entityId: clearanceId,
    });
    revalidatePublicSite();
    return { ok: true as const };
  } catch (err) {
    logger.error("admin.delete_clearance_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return { ok: false as const, error: "Could not remove health clearance right now." };
  }
}

export async function attachParentPhotoAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = mediaUploadConfirmSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid photo metadata.",
    };
  }
  const d = parsed.data;
  if (!d.parentId) return { ok: false as const, error: "Parent ID is required." };

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const parent = store.parents.find((p) => p.id === d.parentId);
    if (!parent) return { ok: false as const, error: "Parent not found." };

    const assetId = crypto.randomUUID();
    const now = new Date();
    store.mediaAssets.unshift({
      id: assetId,
      publicId: d.publicId,
      version: d.version,
      resourceType: d.resourceType,
      deliveryType: d.deliveryType,
      width: d.width ?? null,
      height: d.height ?? null,
      format: d.format,
      bytes: d.bytes,
      altText: d.altText,
      caption: d.caption || null,
      credit: d.credit || null,
      focalX: d.focalX,
      focalY: d.focalY,
      perceptualHash: d.perceptualHash || null,
      folder: d.folder,
      isRealInventoryPhoto: d.isRealInventoryPhoto,
      isSample: false,
      createdAt: now,
    });
    parent.primaryPhotoId = assetId;
    parent.updatedAt = now;

    await recordAuditLog({
      actor: admin,
      action: "parent.photo_attach",
      entityType: "parent",
      entityId: parent.id,
      newValues: { assetId, publicId: d.publicId },
    });
    revalidatePublicSite();
    return { ok: true as const, assetId };
  }

  const db = getDb();
  try {
    const parent = await db.query.parents.findFirst({
      where: eq(schema.parents.id, d.parentId),
    });
    if (!parent) return { ok: false as const, error: "Parent not found." };

    const previousPhotoId = parent.primaryPhotoId;

    const [asset] = await db
      .insert(schema.mediaAssets)
      .values({
        publicId: d.publicId,
        version: d.version,
        resourceType: d.resourceType,
        deliveryType: d.deliveryType,
        width: d.width ?? null,
        height: d.height ?? null,
        format: d.format,
        bytes: d.bytes,
        altText: d.altText,
        caption: d.caption || null,
        credit: d.credit || null,
        focalX: d.focalX,
        focalY: d.focalY,
        perceptualHash: d.perceptualHash || null,
        folder: d.folder,
        isRealInventoryPhoto: d.isRealInventoryPhoto,
        uploadedBy: admin.id,
      })
      .returning();

    if (!asset) return { ok: false as const, error: "Failed to save parent portrait." };

    await db
      .update(schema.parents)
      .set({ primaryPhotoId: asset.id, updatedAt: new Date() })
      .where(eq(schema.parents.id, parent.id));

    // Clean up replaced portrait asset if it existed
    if (previousPhotoId) {
      const prevAsset = await db.query.mediaAssets.findFirst({
        where: eq(schema.mediaAssets.id, previousPhotoId),
      });
      if (prevAsset) {
        await deleteCloudinaryAsset(
          prevAsset.publicId,
          prevAsset.resourceType as "image" | "video" | "raw",
          prevAsset.deliveryType as "upload" | "authenticated" | "private"
        );
        await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
      }
    }

    await recordAuditLog({
      actor: admin,
      action: "parent.photo_attach",
      entityType: "parent",
      entityId: parent.id,
      newValues: { assetId: asset.id, publicId: asset.publicId },
    });
    revalidatePublicSite();
    return { ok: true as const, assetId: asset.id };
  } catch (err) {
    logger.error("admin.attach_parent_photo_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return { ok: false as const, error: "Could not save parent portrait. Please try again." };
  }
}

export async function deleteParentPhotoAction(parentId: string) {
  const admin = await requireAdminApiSession();

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const parent = store.parents.find((p) => p.id === parentId);
    if (parent) {
      parent.primaryPhotoId = null;
      parent.updatedAt = new Date();
    }
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  const parent = await db.query.parents.findFirst({ where: eq(schema.parents.id, parentId) });
  if (!parent || !parent.primaryPhotoId) return { ok: true as const };

  const prevAsset = await db.query.mediaAssets.findFirst({
    where: eq(schema.mediaAssets.id, parent.primaryPhotoId),
  });

  await db
    .update(schema.parents)
    .set({ primaryPhotoId: null, updatedAt: new Date() })
    .where(eq(schema.parents.id, parentId));

  if (prevAsset) {
    await deleteCloudinaryAsset(
      prevAsset.publicId,
      prevAsset.resourceType as "image" | "video" | "raw",
      prevAsset.deliveryType as "upload" | "authenticated" | "private"
    );
    await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
  }

  await recordAuditLog({
    actor: admin,
    action: "parent.photo_delete",
    entityType: "parent",
    entityId: parentId,
  });
  revalidatePublicSite();
  return { ok: true as const };
}

export async function addHealthClearanceAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = healthClearanceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid clearance." };
  }
  const d = parsed.data;
  if (!isDatabaseConfigured()) {
    getLocalStore().healthClearances.unshift({
      id: crypto.randomUUID(),
      parentId: d.parentId,
      testType: d.testType,
      registry: d.registry,
      result: d.result,
      certificateNumber: d.certificateNumber || null,
      testedDate: d.testedDate,
      documentId: null,
      isPublic: d.isPublic,
      createdAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "clearance.create",
      entityType: "parent",
      entityId: d.parentId,
    });
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  await db.insert(schema.healthClearances).values({
    parentId: d.parentId,
    testType: d.testType,
    registry: d.registry,
    result: d.result,
    certificateNumber: d.certificateNumber || null,
    testedDate: d.testedDate,
    isPublic: d.isPublic,
  });
  await recordAuditLog({
    actor: admin,
    action: "clearance.create",
    entityType: "parent",
    entityId: d.parentId,
  });
  revalidatePublicSite();
  return { ok: true as const };
}

export async function createLitterAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = litterFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid litter." };
  }
  const d = parsed.data;
  const slug = `${slugify(d.name)}-${Math.floor(100 + Math.random() * 900)}`;

  if (!isDatabaseConfigured()) {
    const id = crypto.randomUUID();
    const now = new Date();
    getLocalStore().litters.unshift({
      id,
      slug,
      name: d.name,
      sireId: d.sireId || null,
      damId: d.damId || null,
      status: d.status,
      whelpDate: d.whelpDate || null,
      expectedWhelpDate: d.expectedWhelpDate || null,
      expectedGoHomeDate: d.expectedGoHomeDate || null,
      expectedCoatTypes: d.expectedCoatTypes || null,
      expectedColors: d.expectedColors || null,
      waitlistOpen: d.waitlistOpen,
      notes: d.notes || null,
      primaryPhotoId: null,
      isPublished: d.isPublished,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    });
    await recordAuditLog({
      actor: admin,
      action: "litter.create",
      entityType: "litter",
      entityId: id,
    });
    revalidatePublicSite();
    return { ok: true as const, id, slug };
  }

  const db = getDb();
  try {
    const [created] = await db
      .insert(schema.litters)
      .values({
        slug,
        name: d.name,
        sireId: d.sireId || null,
        damId: d.damId || null,
        status: d.status,
        whelpDate: d.whelpDate || null,
        expectedWhelpDate: d.expectedWhelpDate || null,
        expectedGoHomeDate: d.expectedGoHomeDate || null,
        expectedCoatTypes: d.expectedCoatTypes || null,
        expectedColors: d.expectedColors || null,
        waitlistOpen: d.waitlistOpen,
        notes: d.notes || null,
        isPublished: d.isPublished,
      })
      .returning();
    if (!created) return { ok: false as const, error: "Failed to create litter." };
    await recordAuditLog({
      actor: admin,
      action: "litter.create",
      entityType: "litter",
      entityId: created.id,
    });
    revalidatePublicSite();
    return { ok: true as const, id: created.id, slug: created.slug };
  } catch (err) {
    logger.error("admin.create_litter_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not save upcoming litter right now. Please try again.",
    };
  }
}

export async function updateLitterAction(input: { id: string; data: unknown }) {
  const admin = await requireAdminApiSession();
  const parsed = litterFormSchema.safeParse(input.data);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid litter data." };
  }
  const d = parsed.data;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const existing = store.litters.find((l) => l.id === input.id);
    if (!existing) return { ok: false as const, error: "Litter not found." };
    Object.assign(existing, {
      name: d.name,
      sireId: d.sireId || null,
      damId: d.damId || null,
      status: d.status,
      whelpDate: d.whelpDate || null,
      expectedWhelpDate: d.expectedWhelpDate || null,
      expectedGoHomeDate: d.expectedGoHomeDate || null,
      expectedCoatTypes: d.expectedCoatTypes || null,
      expectedColors: d.expectedColors || null,
      waitlistOpen: d.waitlistOpen,
      notes: d.notes || null,
      isPublished: d.isPublished,
      updatedAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "litter.update",
      entityType: "litter",
      entityId: existing.id,
      newValues: { name: existing.name, status: existing.status },
    });
    revalidatePublicSite();
    return { ok: true as const, id: existing.id, slug: existing.slug };
  }

  const db = getDb();
  try {
    const existing = await db.query.litters.findFirst({ where: eq(schema.litters.id, input.id) });
    if (!existing) return { ok: false as const, error: "Litter not found." };

    const [updated] = await db
      .update(schema.litters)
      .set({
        name: d.name,
        sireId: d.sireId || null,
        damId: d.damId || null,
        status: d.status,
        whelpDate: d.whelpDate || null,
        expectedWhelpDate: d.expectedWhelpDate || null,
        expectedGoHomeDate: d.expectedGoHomeDate || null,
        expectedCoatTypes: d.expectedCoatTypes || null,
        expectedColors: d.expectedColors || null,
        waitlistOpen: d.waitlistOpen,
        notes: d.notes || null,
        isPublished: d.isPublished,
        updatedAt: new Date(),
      })
      .where(eq(schema.litters.id, input.id))
      .returning();

    if (!updated) return { ok: false as const, error: "Failed to update litter." };

    await recordAuditLog({
      actor: admin,
      action: "litter.update",
      entityType: "litter",
      entityId: updated.id,
      previousValues: { name: existing.name, status: existing.status },
      newValues: { name: updated.name, status: updated.status },
    });
    revalidatePublicSite();
    return { ok: true as const, id: updated.id, slug: updated.slug };
  } catch (err) {
    logger.error("admin.update_litter_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not update upcoming litter right now. Please try again.",
    };
  }
}

export async function attachLitterPhotoAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = mediaUploadConfirmSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid photo metadata.",
    };
  }
  const d = parsed.data;
  if (!d.litterId) return { ok: false as const, error: "Litter ID is required." };

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const litter = store.litters.find((l) => l.id === d.litterId);
    if (!litter) return { ok: false as const, error: "Litter not found." };

    const assetId = crypto.randomUUID();
    const now = new Date();
    store.mediaAssets.unshift({
      id: assetId,
      publicId: d.publicId,
      version: d.version,
      resourceType: d.resourceType,
      deliveryType: d.deliveryType,
      width: d.width ?? null,
      height: d.height ?? null,
      format: d.format,
      bytes: d.bytes,
      altText: d.altText,
      caption: d.caption || null,
      credit: d.credit || null,
      focalX: d.focalX,
      focalY: d.focalY,
      perceptualHash: d.perceptualHash || null,
      folder: d.folder,
      isRealInventoryPhoto: d.isRealInventoryPhoto,
      isSample: false,
      createdAt: now,
    });
    litter.primaryPhotoId = assetId;
    litter.updatedAt = now;

    await recordAuditLog({
      actor: admin,
      action: "litter.photo_attach",
      entityType: "litter",
      entityId: litter.id,
      newValues: { assetId, publicId: d.publicId },
    });
    revalidatePublicSite();
    return { ok: true as const, assetId };
  }

  const db = getDb();
  try {
    const litter = await db.query.litters.findFirst({
      where: eq(schema.litters.id, d.litterId),
    });
    if (!litter) return { ok: false as const, error: "Litter not found." };

    const previousPhotoId = litter.primaryPhotoId;

    const [asset] = await db
      .insert(schema.mediaAssets)
      .values({
        publicId: d.publicId,
        version: d.version,
        resourceType: d.resourceType,
        deliveryType: d.deliveryType,
        width: d.width ?? null,
        height: d.height ?? null,
        format: d.format,
        bytes: d.bytes,
        altText: d.altText,
        caption: d.caption || null,
        credit: d.credit || null,
        focalX: d.focalX,
        focalY: d.focalY,
        perceptualHash: d.perceptualHash || null,
        folder: d.folder,
        isRealInventoryPhoto: d.isRealInventoryPhoto,
        uploadedBy: admin.id,
      })
      .returning();

    if (!asset) return { ok: false as const, error: "Failed to save litter photo." };

    await db
      .update(schema.litters)
      .set({ primaryPhotoId: asset.id, updatedAt: new Date() })
      .where(eq(schema.litters.id, litter.id));

    if (previousPhotoId) {
      const prevAsset = await db.query.mediaAssets.findFirst({
        where: eq(schema.mediaAssets.id, previousPhotoId),
      });
      if (prevAsset) {
        await deleteCloudinaryAsset(
          prevAsset.publicId,
          prevAsset.resourceType as "image" | "video" | "raw",
          prevAsset.deliveryType as "upload" | "authenticated" | "private"
        );
        await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
      }
    }

    await recordAuditLog({
      actor: admin,
      action: "litter.photo_attach",
      entityType: "litter",
      entityId: litter.id,
      newValues: { assetId: asset.id, publicId: asset.publicId },
    });
    revalidatePublicSite();
    return { ok: true as const, assetId: asset.id };
  } catch (err) {
    logger.error("admin.attach_litter_photo_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return { ok: false as const, error: "Could not save litter photo. Please try again." };
  }
}

export async function deleteLitterPhotoAction(litterId: string) {
  const admin = await requireAdminApiSession();

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const litter = store.litters.find((l) => l.id === litterId);
    if (litter) {
      litter.primaryPhotoId = null;
      litter.updatedAt = new Date();
    }
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  const litter = await db.query.litters.findFirst({ where: eq(schema.litters.id, litterId) });
  if (!litter || !litter.primaryPhotoId) return { ok: true as const };

  const prevAsset = await db.query.mediaAssets.findFirst({
    where: eq(schema.mediaAssets.id, litter.primaryPhotoId),
  });

  await db
    .update(schema.litters)
    .set({ primaryPhotoId: null, updatedAt: new Date() })
    .where(eq(schema.litters.id, litterId));

  if (prevAsset) {
    await deleteCloudinaryAsset(
      prevAsset.publicId,
      prevAsset.resourceType as "image" | "video" | "raw",
      prevAsset.deliveryType as "upload" | "authenticated" | "private"
    );
    await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
  }

  await recordAuditLog({
    actor: admin,
    action: "litter.photo_delete",
    entityType: "litter",
    entityId: litterId,
  });
  revalidatePublicSite();
  return { ok: true as const };
}

export async function deleteLitterAction(litterId: string) {
  const admin = await requireAdminApiSession();

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const idx = store.litters.findIndex((l) => l.id === litterId);
    if (idx >= 0) store.litters.splice(idx, 1);
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  try {
    const litter = await db.query.litters.findFirst({ where: eq(schema.litters.id, litterId) });
    if (!litter) return { ok: true as const };

    const photoId = litter.primaryPhotoId;
    await db.delete(schema.litters).where(eq(schema.litters.id, litterId));

    if (photoId) {
      const prevAsset = await db.query.mediaAssets.findFirst({
        where: eq(schema.mediaAssets.id, photoId),
      });
      if (prevAsset) {
        await deleteCloudinaryAsset(
          prevAsset.publicId,
          prevAsset.resourceType as "image" | "video" | "raw",
          prevAsset.deliveryType as "upload" | "authenticated" | "private"
        );
        await db.delete(schema.mediaAssets).where(eq(schema.mediaAssets.id, prevAsset.id));
      }
    }

    await recordAuditLog({
      actor: admin,
      action: "litter.delete",
      entityType: "litter",
      entityId: litterId,
      previousValues: { name: litter.name, slug: litter.slug },
    });
    revalidatePublicSite();
    return { ok: true as const };
  } catch (err) {
    logger.error("admin.delete_litter_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return { ok: false as const, error: "Could not delete litter right now." };
  }
}

export async function updateApplicationStatusAction(input: {
  applicationId: string;
  status: string;
  sendStatusEmail?: boolean;
  personalNote?: string;
}) {
  const admin = await requireAdminApiSession();
  const parsed = applicationStatusSchema.safeParse(input.status);
  if (!parsed.success) return { ok: false as const, error: "Invalid application status." };
  const nextStatus = parsed.data;

  let applicantEmail = "";
  let applicantName = "";

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const app = store.applications.find((a) => a.id === input.applicationId);
    if (!app) return { ok: false as const, error: "Application not found." };
    app.status = nextStatus;
    app.updatedAt = new Date();
    applicantEmail = app.email;
    applicantName = app.fullName;
  } else {
    const db = getDb();
    const [updated] = await db
      .update(schema.applications)
      .set({ status: nextStatus, reviewedBy: admin.id, updatedAt: new Date() })
      .where(eq(schema.applications.id, input.applicationId))
      .returning();
    if (!updated) return { ok: false as const, error: "Application not found." };
    applicantEmail = updated.email;
    applicantName = updated.fullName;
  }

  await recordAuditLog({
    actor: admin,
    action: "application.status_change",
    entityType: "application",
    entityId: input.applicationId,
    newValues: { status: nextStatus },
  });

  if (
    input.sendStatusEmail &&
    (nextStatus === "approved" ||
      nextStatus === "waitlisted" ||
      nextStatus === "declined" ||
      nextStatus === "matched")
  ) {
    const settings = await getSiteSettings();
    const siteUrl = getSiteUrl();
    const ownerEmail = process.env.BREVO_OWNER_EMAIL || settings.email;
    const mail = await renderApplicationStatusEmail({
      familyName: applicantName,
      status: nextStatus,
      personalNote: input.personalNote,
      siteUrl,
      physicalAddress: settings.physicalMailingAddress,
      businessName: settings.businessName,
    });
    await sendAndLogTransactionalEmail({
      recipientEmail: applicantEmail,
      recipientName: applicantName,
      templateKey: `application_${nextStatus}`,
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      replyToEmail: ownerEmail,
      relatedEntityType: "application",
      relatedEntityId: input.applicationId,
    });
  }

  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/emails");
  return { ok: true as const };
}

export async function sendClientEmailAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = adminClientEmailSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Please check all email fields.",
    };
  }
  const d = parsed.data;

  try {
    const settings = await getSiteSettings();
    const siteUrl = getSiteUrl();
    const ownerEmail =
      process.env.BREVO_OWNER_EMAIL?.trim() ||
      process.env.BREVO_SENDER_EMAIL?.trim() ||
      (settings.email && !settings.email.includes("[")
        ? settings.email
        : "chichiliciouspuppies@gmail.com");

    const ctaUrl =
      d.ctaPath && d.ctaPath.trim()
        ? d.ctaPath.startsWith("http")
          ? d.ctaPath.trim()
          : `${siteUrl}${d.ctaPath.startsWith("/") ? d.ctaPath.trim() : `/${d.ctaPath.trim()}`}`
        : null;

    const rendered = await renderBrandedCustomEmail({
      subject: d.subject,
      body: d.body,
      calloutNote: d.calloutNote || null,
      ctaLabel: d.ctaLabel || null,
      ctaUrl,
      businessName: settings.businessName,
      contactEmail: ownerEmail,
      siteUrl,
      showBanner: d.templateKey !== "application_declined",
      physicalAddress: settings.physicalMailingAddress,
    });

    const relatedEntityType = d.applicationId
      ? "application"
      : d.inquiryId
        ? "inquiry"
        : "manual_client_email";
    const relatedEntityId = d.applicationId || d.inquiryId || undefined;

    const sendRes = await sendAndLogTransactionalEmail({
      recipientEmail: d.recipientEmail,
      recipientName: d.recipientName,
      templateKey: d.templateKey,
      subject: rendered.subject,
      htmlContent: rendered.html,
      textContent: rendered.text,
      replyToEmail: ownerEmail,
      relatedEntityType,
      relatedEntityId,
    });

    if (!sendRes.ok) {
      return {
        ok: false as const,
        error: sendRes.error || "Brevo could not deliver this email. Please verify Brevo settings.",
      };
    }

    // Optionally update the application's status in the pipeline when sending
    if (d.applicationId && d.updateApplicationStatusTo) {
      if (!isDatabaseConfigured()) {
        const app = getLocalStore().applications.find((a) => a.id === d.applicationId);
        if (app) {
          app.status = d.updateApplicationStatusTo;
          app.updatedAt = new Date();
        }
      } else {
        const db = getDb();
        await db
          .update(schema.applications)
          .set({
            status: d.updateApplicationStatusTo,
            reviewedBy: admin.id,
            updatedAt: new Date(),
          })
          .where(eq(schema.applications.id, d.applicationId));
      }
    }

    await recordAuditLog({
      actor: admin,
      action: "client_email.send",
      entityType: relatedEntityType,
      entityId: relatedEntityId || sendRes.emailLogId || d.recipientEmail,
      newValues: {
        recipientEmail: d.recipientEmail,
        templateKey: d.templateKey,
        subject: d.subject,
        updatedStatus: d.updateApplicationStatusTo ?? null,
      },
    });

    invalidateAllAppCaches();
    revalidatePath("/admin/inquiries");
    revalidatePath("/admin/emails");

    return {
      ok: true as const,
      messageId: sendRes.messageId,
      simulated: Boolean(sendRes.messageId?.startsWith("simulated-")),
    };
  } catch (err) {
    logger.error("admin.send_client_email_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return {
      ok: false as const,
      error: "Could not send client email right now. Please try again.",
    };
  }
}

export async function createTestimonialAction(rawInput: unknown) {
  const admin = await requireAdminApiSession();
  const parsed = testimonialFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid testimonial." };
  }
  const d = parsed.data;
  if (!isDatabaseConfigured()) {
    const id = crypto.randomUUID();
    getLocalStore().testimonials.unshift({
      id,
      familyName: d.familyName,
      location: d.location,
      puppyName: d.puppyName || null,
      puppyId: null,
      quote: d.quote,
      photoAssetId: null,
      consentVerified: d.consentVerified,
      isApproved: d.isApproved,
      isSample: false,
      deletedAt: null,
      createdAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "testimonial.create",
      entityType: "testimonial",
      entityId: id,
    });
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  const [created] = await db
    .insert(schema.testimonials)
    .values({
      familyName: d.familyName,
      location: d.location,
      puppyName: d.puppyName || null,
      quote: d.quote,
      consentVerified: d.consentVerified,
      isApproved: d.isApproved,
    })
    .returning();
  if (created) {
    await recordAuditLog({
      actor: admin,
      action: "testimonial.create",
      entityType: "testimonial",
      entityId: created.id,
    });
  }
  revalidatePublicSite();
  return { ok: true as const };
}

export async function saveSiteSettingsAction(rawInput: unknown) {
  const admin = await requireAdminApiSession("owner");
  const parsed = siteSettingsFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid settings." };
  }
  const d = parsed.data;
  if (!isDatabaseConfigured()) {
    const s = getLocalStore().settings;
    Object.assign(s, {
      ...d,
      stateLicenseNumber: d.stateLicenseNumber || null,
      akcKennelName: d.akcKennelName || null,
      clubMemberships: d.clubMemberships || null,
      defaultDepositCents: d.defaultDepositCents ?? null,
      heroPhotoCredit: d.heroPhotoCredit || null,
      updatedAt: new Date(),
    });
    await recordAuditLog({
      actor: admin,
      action: "site_settings.update",
      entityType: "site_settings",
      entityId: s.id,
    });
    revalidatePublicSite();
    return { ok: true as const };
  }

  const db = getDb();
  await db
    .insert(schema.siteSettings)
    .values({
      key: "default",
      businessName: d.businessName,
      tagline: d.tagline,
      locationDisplay: d.locationDisplay,
      phone: d.phone,
      email: d.email,
      responseTime: d.responseTime,
      stateLicenseNumber: d.stateLicenseNumber || null,
      akcKennelName: d.akcKennelName || null,
      clubMemberships: d.clubMemberships || null,
      physicalMailingAddress: d.physicalMailingAddress,
      defaultDepositCents: d.defaultDepositCents ?? null,
      placementFeeRangeNote: d.placementFeeRangeNote,
      depositTermsSummary: d.depositTermsSummary,
      legalDisclaimer: d.legalDisclaimer,
      heroPhotoCredit: d.heroPhotoCredit || null,
      updatedBy: admin.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.siteSettings.key,
      set: {
        businessName: d.businessName,
        tagline: d.tagline,
        locationDisplay: d.locationDisplay,
        phone: d.phone,
        email: d.email,
        responseTime: d.responseTime,
        stateLicenseNumber: d.stateLicenseNumber || null,
        akcKennelName: d.akcKennelName || null,
        clubMemberships: d.clubMemberships || null,
        physicalMailingAddress: d.physicalMailingAddress,
        defaultDepositCents: d.defaultDepositCents ?? null,
        placementFeeRangeNote: d.placementFeeRangeNote,
        depositTermsSummary: d.depositTermsSummary,
        legalDisclaimer: d.legalDisclaimer,
        heroPhotoCredit: d.heroPhotoCredit || null,
        updatedBy: admin.id,
        updatedAt: new Date(),
      },
    });

  revalidatePublicSite();
  return { ok: true as const };
}
