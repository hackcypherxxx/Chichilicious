import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { verifyCloudinaryWebhookSignature } from "@/lib/cloudinary";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/http";
import { logger } from "@/lib/logger";

/**
 * Signature-verified, rate-limited Cloudinary notification webhook.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit("webhook", `cld:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const rawBody = await request.text();
  const timestampHeader = request.headers.get("x-cld-timestamp");
  const signatureHeader = request.headers.get("x-cld-signature");

  if (!verifyCloudinaryWebhookSignature({ rawBody, timestampHeader, signatureHeader })) {
    logger.warn("cloudinary.webhook_invalid_signature");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: {
    notification_type?: string;
    public_id?: string;
    version?: number;
    width?: number;
    height?: number;
    bytes?: number;
    format?: string;
  };

  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (payload.notification_type === "upload" && payload.public_id && isDatabaseConfigured()) {
    const db = getDb();
    await db
      .update(schema.mediaAssets)
      .set({
        ...(typeof payload.version === "number" ? { version: payload.version } : {}),
        ...(typeof payload.width === "number" ? { width: payload.width } : {}),
        ...(typeof payload.height === "number" ? { height: payload.height } : {}),
        ...(typeof payload.bytes === "number" ? { bytes: payload.bytes } : {}),
        ...(payload.format ? { format: payload.format } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.mediaAssets.publicId, payload.public_id));
  }

  return NextResponse.json({ ok: true });
}
