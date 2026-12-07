import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/http";
import { analyzeChihuahuaParentPhoto } from "@/lib/ai/gemini-parent-vision";
import { getGeminiModelCascade, isGeminiConfigured } from "@/lib/ai/gemini-puppy-vision";
import { logger } from "@/lib/logger";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET() {
  try {
    await requireAdminApiSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cascade = getGeminiModelCascade();
  return NextResponse.json({
    configured: isGeminiConfigured(),
    primaryModel: cascade[0],
    fallbackModels: cascade.slice(1),
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let admin;
  try {
    admin = await requireAdminApiSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkRateLimit("media_upload", `ai-parent:${admin.id}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many AI analysis requests. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add your free Google AI Studio key to .env to enable AI Parent Quick-Post.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data containing a parent photograph." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Please select a parent photo to analyze." },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image is too large. Please upload a photo under 10 MB." },
      { status: 413 }
    );
  }

  const mimeType = (file.type || "image/jpeg").toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: "Unsupported image format. Please use JPG, PNG, WebP, or AVIF." },
      { status: 400 }
    );
  }

  const sexRaw = formData.get("sex");
  const nameRaw = formData.get("nameHint");

  const hints = {
    sex: sexRaw === "male" || sexRaw === "female" ? (sexRaw as "male" | "female") : undefined,
    nameHint:
      typeof nameRaw === "string" && nameRaw.trim() ? nameRaw.trim().slice(0, 60) : undefined,
  };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const imageBase64 = buffer.toString("base64");

    const result = await analyzeChihuahuaParentPhoto({
      imageBase64,
      mimeType,
      hints,
    });

    logger.info("ai.parent_photo_analyzed", {
      adminId: admin.id,
      model: result.model,
      latencyMs: result.latencyMs,
      usedFallback: result.usedFallback,
      isChihuahua: result.draft.isChihuahua,
      confidence: result.draft.confidence,
    });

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
    const rawMsg = err instanceof Error ? err.message : "Unable to analyze photograph.";
    logger.error("ai.parent_photo_analysis_failed", {
      adminId: admin.id,
      error: rawMsg,
    });
    return NextResponse.json(
      {
        error: rawMsg.includes("GEMINI_API_KEY")
          ? rawMsg
          : "AI analysis could not be completed for this photograph. Please try again or enter details manually.",
      },
      { status: 502 }
    );
  }
}
