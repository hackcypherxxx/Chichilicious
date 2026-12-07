import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { createLocalPreviewCookie, isLocalPreviewAuthAllowed } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db";
import { ensureDatabaseInitialized } from "@/lib/db/bootstrap";
import {
  getAdminDashboardMetrics,
  getAdminInquiriesAndApplications,
  getAdminLitters,
  getAdminParents,
} from "@/features/admin/service";
import { getAllAdminPuppies } from "@/features/puppies/service";
import { getSiteSettings } from "@/features/site/service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, isSameOriginRequest, timingSafeEqualString } from "@/lib/security/http";
import { logger } from "@/lib/logger";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit("admin_auth", `ip:${ip}`);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait before trying again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid email address or password." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email address or password." }, { status: 401 });
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // Secondary per-account rate limit prevents distributed credential stuffing across rotating IPs
  const emailLimit = await checkRateLimit("admin_auth", `acct:${email}`);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait before trying again." },
      { status: 429 }
    );
  }

  // Live Neon Postgres + Better Auth path
  if (isDatabaseConfigured()) {
    try {
      await ensureDatabaseInitialized();
      const auth = getAuth();
      const res = await auth.api.signInEmail({
        body: { email, password },
        asResponse: true,
      });

      if (!res.ok) {
        logger.warn("auth.login_failed", { ip });
        return NextResponse.json({ error: "Invalid email address or password." }, { status: 401 });
      }

      const nextRes = NextResponse.json({ ok: true });
      const cookiesList =
        typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
      if (cookiesList.length > 0) {
        for (const c of cookiesList) {
          nextRes.headers.append("set-cookie", c);
        }
      } else {
        const setCookie = res.headers.get("set-cookie");
        if (setCookie) {
          nextRes.headers.set("set-cookie", setCookie);
        }
      }
      // Pre-warm core Admin Studio datasets asynchronously right after sign-in
      after(async () => {
        await Promise.allSettled([
          getAdminDashboardMetrics(),
          getAllAdminPuppies(false),
          getAdminParents(),
          getAdminLitters(),
          getAdminInquiriesAndApplications(),
          getSiteSettings(),
        ]);
      });

      return nextRes;
    } catch (err) {
      logger.error("auth.login_exception", {
        message: err instanceof Error ? err.message : "unknown",
      });
      return NextResponse.json(
        { error: "Unable to sign in right now. Please try again." },
        { status: 500 }
      );
    }
  }

  // Non-production local preview / E2E test path (no DATABASE_URL configured)
  if (isLocalPreviewAuthAllowed()) {
    const expectedEmail = (
      process.env.ADMIN_INITIAL_EMAIL || "owner@chichilicious.local"
    ).toLowerCase();
    const expectedPassword = process.env.ADMIN_INITIAL_PASSWORD || "ChichiEditorial2026!";

    const emailMatch = timingSafeEqualString(email, expectedEmail);
    const passMatch = timingSafeEqualString(password, expectedPassword);

    if (!emailMatch || !passMatch) {
      return NextResponse.json({ error: "Invalid email address or password." }, { status: 401 });
    }

    await createLocalPreviewCookie({
      id: "00000000-0000-4000-8000-000000000099",
      email: expectedEmail,
      name: process.env.ADMIN_INITIAL_NAME || "Breeder Owner",
      role: "owner",
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Authentication unavailable." }, { status: 503 });
}
