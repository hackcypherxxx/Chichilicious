import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/http";
import { analyzeChihuahuaLitterPhoto } from "@/lib/ai/gemini-litter-vision";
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

  const rl = await checkRateLimit("media_upload", `ai-litter:${admin.id}`);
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
          "GEMINI_API_KEY is not configured. Add your free Google AI Studio key to .env to enable AI Litter Quick-Post.",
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
      { error: "Expected multipart form data containing a litter photograph." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Please select a litter photo to analyze." },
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

  const statusRaw = formData.get("status");
  const sireNameRaw = formData.get("sireName");
  const damNameRaw = formData.get("damName");

  const hints = {
    status:
      statusRaw === "planned" || statusRaw === "expecting" || statusRaw === "born"
        ? (statusRaw as "planned" | "expecting" | "born")
        : undefined,
    sireName:
      typeof sireNameRaw === "string" && sireNameRaw.trim()
        ? sireNameRaw.trim().slice(0, 60)
        : undefined,
    damName:
      typeof damNameRaw === "string" && damNameRaw.trim()
        ? damNameRaw.trim().slice(0, 60)
        : undefined,
  };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const imageBase64 = buffer.toString("base64");

    const result = await analyzeChihuahuaLitterPhoto({
      imageBase64,
      mimeType,
      hints,
    });

    logger.info("ai.litter_photo_analyzed", {
      adminId: admin.id,
      model: result.model,
      latencyMs: result.latencyMs,
      usedFallback: result.usedFallback,
      isChihuahuaLitter: result.draft.isChihuahuaLitter,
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
    logger.error("ai.litter_photo_analysis_failed", {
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
