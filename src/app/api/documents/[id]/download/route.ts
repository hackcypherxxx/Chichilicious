import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import { createSignedPrivateDocumentUrl } from "@/lib/cloudinary";

/**
 * Private documents (contracts, vet records, registration papers) are NEVER publicly reachable.
 * This handler enforces authorization and issues a short-lived (5 minute) signed Cloudinary URL.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid document identifier." }, { status: 400 });
  }

  let docRecord: {
    id: string;
    title: string;
    isPublic: boolean;
    publicId: string;
    resourceType: "image" | "video" | "raw";
    deliveryType: "upload" | "authenticated" | "private";
  } | null = null;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const doc = store.documents.find((d) => d.id === id);
    const asset = doc ? store.mediaAssets.find((m) => m.id === doc.mediaAssetId) : undefined;
    if (doc && asset) {
      docRecord = {
        id: doc.id,
        title: doc.title,
        isPublic: doc.isPublic,
        publicId: asset.publicId,
        resourceType: asset.resourceType,
        deliveryType: asset.deliveryType,
      };
    }
  } else {
    const db = getDb();
    const [row] = await db
      .select({ doc: schema.documents, asset: schema.mediaAssets })
      .from(schema.documents)
      .innerJoin(schema.mediaAssets, eq(schema.documents.mediaAssetId, schema.mediaAssets.id))
      .where(eq(schema.documents.id, id))
      .limit(1);

    if (row) {
      docRecord = {
        id: row.doc.id,
        title: row.doc.title,
        isPublic: row.doc.isPublic,
        publicId: row.asset.publicId,
        resourceType: row.asset.resourceType,
        deliveryType: row.asset.deliveryType,
      };
    }
  }

  if (!docRecord) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  // Enforce authorization strictly for any non-public or authenticated/private document.
  // Return opaque 404 (not 401) so unauthenticated callers cannot enumerate private document UUIDs.
  if (!docRecord.isPublic || docRecord.deliveryType !== "upload") {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
  }

  try {
    const signedUrl = createSignedPrivateDocumentUrl(
      docRecord.publicId,
      docRecord.resourceType,
      300
    );
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return NextResponse.json({ error: "Document unavailable." }, { status: 503 });
  }
}
