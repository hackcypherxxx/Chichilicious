import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/http";
import { createSignedUploadParams, type UploadFolderScope } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

const signRequestSchema = z.object({
  scopeType: z.enum(["puppy", "parent", "litter", "site", "document_private", "document_public"]),
  slug: z.string().trim().max(90).optional(),
  resourceType: z.enum(["image", "video", "raw"]).default("image"),
  isPrivateDocument: z.boolean().default(false),
});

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

  const rl = await checkRateLimit("media_upload", admin.id);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Please wait briefly and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = signRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid upload parameters." },
      { status: 400 }
    );
  }

  const { scopeType, slug, resourceType, isPrivateDocument } = parsed.data;
  let scope: UploadFolderScope;
  if (scopeType === "puppy") {
    scope = { type: "puppy", slug: slug || "unassigned" };
  } else if (scopeType === "parent") {
    scope = { type: "parent", slug: slug || "unassigned" };
  } else if (scopeType === "litter") {
    scope = { type: "litter", slug: slug || "unassigned" };
  } else {
    scope = { type: scopeType };
  }

  try {
    const signed = createSignedUploadParams({
      scope,
      resourceType,
      isPrivateDocument,
    });
    return NextResponse.json({ ok: true, upload: signed });
  } catch (err) {
    logger.warn("cloudinary.sign_unavailable", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      { error: "Media upload service is temporarily unavailable." },
      { status: 503 }
    );
  }
}
