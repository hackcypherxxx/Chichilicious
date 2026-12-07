import "server-only";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { logger } from "@/lib/logger";
import { slugify } from "@/lib/utils";

export type UploadFolderScope =
  | { type: "puppy"; slug: string }
  | { type: "parent"; slug: string }
  | { type: "litter"; slug: string }
  | { type: "site" }
  | { type: "document_private" }
  | { type: "document_public" };

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  uploadPreset: string;
  resourceType: "image" | "video" | "raw";
  deliveryType: "upload" | "authenticated";
  allowedFormats: string[];
  maxFileSizeBytes: number;
  transformation?: string;
}

const IMAGE_ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"];
const VIDEO_ALLOWED_FORMATS = ["mp4", "mov", "webm"];
const DOC_ALLOWED_FORMATS = ["pdf", "jpg", "jpeg", "png"];

function ensureConfigured(): { cloudName: string; apiKey: string; apiSecret: string } {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary server credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
}

export function resolveCloudinaryFolder(scope: UploadFolderScope): string {
  const envName = process.env.APP_ENV || "local";
  const prefix = `chichilicious/${envName}`;
  switch (scope.type) {
    case "puppy":
      return `${prefix}/puppies/${slugify(scope.slug) || "unassigned"}`;
    case "parent":
      return `${prefix}/parents/${slugify(scope.slug) || "unassigned"}`;
    case "litter":
      return `${prefix}/litters/${slugify(scope.slug) || "unassigned"}`;
    case "site":
      return `${prefix}/site`;
    case "document_private":
      return `${prefix}/documents/private`;
    case "document_public":
      return `${prefix}/documents/public`;
  }
}

/**
 * Generates a short-lived signed upload signature for direct browser -> Cloudinary upload.
 * Strips EXIF/GPS metadata via incoming transformation on images so GPS coordinates are never stored.
 */
export function createSignedUploadParams(params: {
  scope: UploadFolderScope;
  resourceType: "image" | "video" | "raw";
  isPrivateDocument?: boolean;
}): SignedUploadPayload {
  const { cloudName, apiKey, apiSecret } = ensureConfigured();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = resolveCloudinaryFolder(params.scope);
  const randomId = crypto.randomBytes(10).toString("hex");
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || "chichilicious_signed_preset";

  const isPrivate = Boolean(params.isPrivateDocument) || params.scope.type === "document_private";
  const deliveryType: "upload" | "authenticated" = isPrivate ? "authenticated" : "upload";

  const allowedFormats =
    params.resourceType === "image"
      ? IMAGE_ALLOWED_FORMATS
      : params.resourceType === "video"
        ? VIDEO_ALLOWED_FORMATS
        : DOC_ALLOWED_FORMATS;

  const maxFileSizeBytes =
    params.resourceType === "video"
      ? 50 * 1024 * 1024
      : params.resourceType === "raw"
        ? 15 * 1024 * 1024
        : 10 * 1024 * 1024;

  // Incoming transformation strips all EXIF/GPS/IPTC location metadata at ingest
  const transformation =
    params.resourceType === "image" ? "c_limit,w_2400,h_2400,fl_strip_profile" : undefined;

  const signableParams: Record<string, string | number> = {
    allowed_formats: allowedFormats.join(","),
    folder,
    public_id: randomId,
    timestamp,
    type: deliveryType,
    upload_preset: uploadPreset,
  };
  if (transformation) {
    signableParams.transformation = transformation;
  }

  const signature = cloudinary.utils.api_sign_request(signableParams, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    publicId: randomId,
    uploadPreset,
    resourceType: params.resourceType,
    deliveryType,
    allowedFormats,
    maxFileSizeBytes,
    transformation,
  };
}

/**
 * Generates a short-lived signed URL for private/authenticated documents (contracts, vet records, papers).
 * Must ONLY be called after server-side authorization succeeds.
 */
export function createSignedPrivateDocumentUrl(
  publicId: string,
  resourceType: "image" | "raw" | "video" = "raw",
  ttlSeconds = 300
): string {
  ensureConfigured();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

  return cloudinary.url(publicId, {
    resource_type: resourceType,
    type: "authenticated",
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  });
}

/**
 * Deletes an asset from Cloudinary via the server-side Admin API with retry.
 */
export async function deleteCloudinaryAsset(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "image",
  deliveryType: "upload" | "authenticated" | "private" = "upload"
): Promise<{ ok: boolean; error?: string }> {
  if (!process.env.CLOUDINARY_API_SECRET) {
    logger.warn("cloudinary.delete_skipped_unconfigured", { publicId });
    return { ok: true };
  }

  ensureConfigured();
  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type: deliveryType,
        invalidate: true,
      });
      if (res.result === "ok" || res.result === "not found") {
        return { ok: true };
      }
      lastError = String(res.result);
    } catch (err) {
      lastError = err instanceof Error ? err.message : "unknown_error";
    }
  }

  logger.error("cloudinary.delete_failed", { publicId, lastError });
  return { ok: false, error: lastError };
}

/**
 * Verifies Cloudinary notification webhook signature and rejects stale timestamps (> 5 min).
 */
export function verifyCloudinaryWebhookSignature(params: {
  rawBody: string;
  timestampHeader: string | null;
  signatureHeader: string | null;
}): boolean {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret || !params.timestampHeader || !params.signatureHeader) return false;

  const ts = Number(params.timestampHeader);
  if (!Number.isFinite(ts)) return false;

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - ts);
  if (ageSeconds > 300) {
    logger.warn("cloudinary.webhook_replay_rejected", { ageSeconds });
    return false;
  }

  const expected = crypto
    .createHash("sha1")
    .update(`${params.rawBody}${params.timestampHeader}${secret}`)
    .digest("hex");

  const sigBuf = Buffer.from(params.signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}
