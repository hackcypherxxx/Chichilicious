import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logger";

const EVENT_STATUS_MAP: Record<
  string,
  "sent" | "delivered" | "bounced" | "blocked" | "complaint" | undefined
> = {
  request: "sent",
  delivered: "delivered",
  hard_bounce: "bounced",
  soft_bounce: "bounced",
  invalid_email: "bounced",
  blocked: "blocked",
  spam: "complaint",
  unsubscribed: "delivered",
};

function verifyBrevoSecret(request: Request): boolean {
  const configuredSecret = process.env.BREVO_WEBHOOK_SECRET?.trim();
  if (
    !configuredSecret ||
    configuredSecret.length < 16 ||
    configuredSecret.includes("replace-with")
  ) {
    return false;
  }

  // Header-only verification (never accept secrets in URL query params where they leak into logs)
  const provided =
    request.headers.get("x-brevo-webhook-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";

  if (!provided) return false;
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(configuredSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Brevo transactional email delivery webhook.
 * Secret-verified, rate-limited, idempotent, and rejects stale replays (> 10 minutes).
 */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "brevo";
  const rl = await checkRateLimit("webhook", ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  if (!verifyBrevoSecret(request)) {
    logger.warn("brevo.webhook_unauthorized");
    return NextResponse.json({ error: "Unauthorized webhook signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    "message-id"?: string;
    ts_event?: number;
    reason?: string;
  };

  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Replay window protection (10 min tolerance)
  if (typeof payload.ts_event === "number") {
    const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - payload.ts_event);
    if (ageSeconds > 600) {
      logger.warn("brevo.webhook_replay_rejected", { ageSeconds });
      return NextResponse.json({ error: "Stale webhook timestamp rejected" }, { status: 400 });
    }
  }

  const messageId = payload["message-id"];
  const mappedStatus = payload.event ? EVENT_STATUS_MAP[payload.event] : undefined;

  if (!messageId || !mappedStatus) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const row = store.emailLogs.find((e) => e.brevoMessageId === messageId);
    if (row) {
      row.status = mappedStatus;
      if (mappedStatus === "delivered") row.deliveredAt = new Date();
      if (payload.reason) row.errorDetails = payload.reason;
    }
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  await db
    .update(schema.emailLog)
    .set({
      status: mappedStatus,
      ...(mappedStatus === "delivered" ? { deliveredAt: new Date() } : {}),
      ...(payload.reason ? { errorDetails: payload.reason.slice(0, 500) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.emailLog.brevoMessageId, messageId));

  return NextResponse.json({ ok: true });
}
