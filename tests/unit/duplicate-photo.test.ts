import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("Duplicate Puppy Photo Enforcement", () => {
  it("flags duplicate Cloudinary public_id or perceptual_hash across different puppy profiles", async () => {
    delete process.env.DATABASE_URL;
    const { getLocalStore } = await import("@/lib/db/local-store");
    const { detectDuplicatePuppyPhoto } = await import("@/features/puppies/service");

    const store = getLocalStore();
    const puppyAId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const puppyBId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const assetId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

    store.puppies.push({
      id: puppyAId,
      slug: "alpha-test",
      name: "Alpha",
      litterId: null,
      sireId: null,
      damId: null,
      sex: "male",
      dob: "2026-09-01",
      coatType: "smooth",
      coatColor: "Fawn",
      markings: null,
      currentWeightOz: 28,
      expectedAdultWeightMinLbs: 4,
      expectedAdultWeightMaxLbs: 5,
      weightLog: [],
      personalityNotes: null,
      status: "available",
      isPublished: true,
      feeEnabled: false,
      placementFeeCents: null,
      depositCents: null,
      microchipNumber: null,
      goHomeReadyDate: null,
      videoAssetId: null,
      isSample: false,
      deletedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    store.mediaAssets.push({
      id: assetId,
      publicId: "chichilicious/local/puppies/alpha/unique-123",
      version: 1,
      resourceType: "image",
      deliveryType: "upload",
      width: 1200,
      height: 1500,
      format: "webp",
      bytes: 120000,
      altText: "Fawn smooth coat Chihuahua puppy sitting in daylight",
      caption: null,
      credit: null,
      focalX: 0.5,
      focalY: 0.4,
      perceptualHash: "phash-abc-999",
      folder: "chichilicious/local/puppies/alpha",
      isRealInventoryPhoto: true,
      isSample: false,
      createdAt: new Date(),
    });

    store.puppyPhotos.push({
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      puppyId: puppyAId,
      mediaAssetId: assetId,
      isPrimary: true,
      sortOrder: 0,
      createdAt: new Date(),
    });

    const dupByPublicId = await detectDuplicatePuppyPhoto({
      publicId: "chichilicious/local/puppies/alpha/unique-123",
      excludePuppyId: puppyBId,
    });
    expect(dupByPublicId.duplicate).toBe(true);
    expect(dupByPublicId.existingPuppyName).toBe("Alpha");

    const dupByPhash = await detectDuplicatePuppyPhoto({
      publicId: "chichilicious/local/puppies/beta/different-id",
      perceptualHash: "phash-abc-999",
      excludePuppyId: puppyBId,
    });
    expect(dupByPhash.duplicate).toBe(true);

    const uniquePhoto = await detectDuplicatePuppyPhoto({
      publicId: "chichilicious/local/puppies/beta/brand-new",
      perceptualHash: "phash-xyz-111",
      excludePuppyId: puppyBId,
    });
    expect(uniquePhoto.duplicate).toBe(false);
  });
});
