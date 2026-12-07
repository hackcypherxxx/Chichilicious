import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/http";

const emailSchema = z.string().trim().email().max(254);

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit("public_form", `unsub:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const parsedEmail = emailSchema.safeParse(searchParams.get("email"));

  if (parsedEmail.success) {
    const email = parsedEmail.data.toLowerCase();
    if (!isDatabaseConfigured()) {
      const store = getLocalStore();
      for (const row of store.waitlistConsents) {
        if (row.email === email) {
          row.doubleOptInStatus = "unsubscribed";
          row.unsubscribedAt = new Date();
        }
      }
    } else {
      const db = getDb();
      await db
        .update(schema.newsletterConsents)
        .set({
          doubleOptInStatus: "unsubscribed",
          unsubscribedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.newsletterConsents.email, email));
    }
  }

  const siteUrl = process.env.SITE_URL || "http://localhost:3000";
  return NextResponse.redirect(`${siteUrl}/upcoming-litters?unsubscribed=1`, {
    headers: { "Cache-Control": "no-store" },
  });
}
