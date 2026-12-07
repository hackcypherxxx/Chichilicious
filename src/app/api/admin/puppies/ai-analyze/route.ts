import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth/session";
import {
  analyzeChihuahuaPuppyPhoto,
  getGeminiModelCascade,
  isGeminiConfigured,
} from "@/lib/ai/gemini-puppy-vision";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { ensureDatabaseInitialized } from "@/lib/db/bootstrap";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/http";
import { logger } from "@/lib/logger";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET() {
  try {
    await requireAdminApiSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cascade = getGeminiModelCascade();
  return NextResponse.json({
    configured: isGeminiConfigured(),
    primaryModel: cascade[0] || "gemini-3.5-flash-lite",
    fallbackModels: cascade.slice(1),
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let admin: Awaited<ReturnType<typeof requireAdminApiSession>>;
  try {
    admin = await requireAdminApiSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkRateLimit("ai_vision", admin.id);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "AI analysis rate limit reached. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not set in .env yet. Paste your free Google AI Studio key into GEMINI_API_KEY and restart the server.",
        code: "GEMINI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a Chihuahua puppy photograph to analyze." },
        { status: 400 }
      );
    }

    const mimeType = file.type.toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image format. Please upload a JPEG, PNG, or WebP photograph." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be between 1 KB and 10 MB." }, { status: 400 });
    }

    const rawSex = formData.get("sex");
    const rawAgeWeeks = formData.get("ageWeeks");
    const rawWeightOz = formData.get("currentWeightOz");
    const rawNameHint = formData.get("nameHint");
    const rawPuppyId = formData.get("puppyId");

    const bytes = await file.arrayBuffer();
    const imageBase64 = Buffer.from(bytes).toString("base64");

    const parsedWeeks =
      typeof rawAgeWeeks === "string" && rawAgeWeeks.trim() !== ""
        ? Math.round(Number(rawAgeWeeks))
        : NaN;

    const result = await analyzeChihuahuaPuppyPhoto({
      imageBase64,
      mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
      hints: {
        sex: rawSex === "male" || rawSex === "female" ? rawSex : undefined,
        ageWeeks:
          Number.isFinite(parsedWeeks) && parsedWeeks >= 1 && parsedWeeks <= 260
            ? parsedWeeks
            : undefined,
        currentWeightOz:
          typeof rawWeightOz === "string" && Number(rawWeightOz) > 0
            ? Number(rawWeightOz)
            : undefined,
        nameHint:
          typeof rawNameHint === "string" && rawNameHint.trim() ? rawNameHint.trim() : undefined,
      },
    });

    // Record generation log in Neon Postgres (best-effort, never blocks admin flow)
    if (isDatabaseConfigured()) {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        await db.insert(schema.aiGenerationLogs).values({
          actorId: admin.id,
          actorEmail: admin.email,
          puppyId:
            typeof rawPuppyId === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawPuppyId)
              ? rawPuppyId
              : null,
          model: result.model,
          status: result.usedFallback ? "fallback_succeeded" : "succeeded",
          latencyMs: result.latencyMs,
          outputSummary: {
            isChihuahuaPuppy: result.draft.isChihuahuaPuppy,
            confidence: result.draft.confidence,
            coatType: result.draft.coatType,
            coatColor: result.draft.coatColor,
            suggestedName: result.draft.suggestedName,
          },
        });
      } catch (logErr) {
        logger.warn("ai.log_insert_failed", {
          error: logErr instanceof Error ? logErr.message : String(logErr),
        });
      }
    }

    return NextResponse.json({
      ok: true,
      draft: result.draft,
      meta: {
        model: result.model,
        latencyMs: result.latencyMs,
        usedFallback: result.usedFallback,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI analysis failed.";
    logger.error("ai.puppy_analyze_failed", { error: message });

    if (isDatabaseConfigured()) {
      try {
        await ensureDatabaseInitialized();
        const db = getDb();
        await db.insert(schema.aiGenerationLogs).values({
          actorId: admin.id,
          actorEmail: admin.email,
          model: getGeminiModelCascade()[0] || "gemini-3.5-flash-lite",
          status: "failed",
          errorMessage: message.slice(0, 500),
        });
      } catch {
        // Ignore secondary logging error
      }
    }

    return NextResponse.json(
      { error: "AI photo analysis could not complete right now. Please try again." },
      { status: 500 }
    );
  }
}
