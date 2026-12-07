import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getAuth } from "./index";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";

export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin";
}

const LOCAL_COOKIE_NAME = "chichi_local_admin_session";

function signLocalPayload(payload: string): string {
  const secret = process.env.AUTH_SECRET || "local-dev-session-secret-not-for-production";
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Local-preview / E2E session helper.
 * ONLY active when DATABASE_URL is not configured AND APP_ENV !== 'production'.
 * Production always uses Better Auth backed by Neon Postgres.
 */
export function isLocalPreviewAuthAllowed(): boolean {
  return !isDatabaseConfigured() && process.env.APP_ENV !== "production";
}

export async function createLocalPreviewCookie(user: AdminSessionUser): Promise<void> {
  if (!isLocalPreviewAuthAllowed()) {
    throw new Error("Local preview auth is disabled when database or production mode is active.");
  }
  const encoded = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
  const sig = signLocalPayload(encoded);
  const store = await cookies();
  store.set(LOCAL_COOKIE_NAME, `${encoded}.${sig}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function clearLocalPreviewCookie(): Promise<void> {
  const store = await cookies();
  store.delete(LOCAL_COOKIE_NAME);
}

async function readLocalPreviewSession(): Promise<AdminSessionUser | null> {
  if (!isLocalPreviewAuthAllowed()) return null;
  const store = await cookies();
  const raw = store.get(LOCAL_COOKIE_NAME)?.value;
  if (!raw || !raw.includes(".")) return null;

  const [encoded, sig] = raw.split(".");
  if (!encoded || !sig) return null;
  const expected = signLocalPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionUser;
    if (parsed.id && parsed.email && (parsed.role === "owner" || parsed.role === "admin")) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Retrieves the currently authenticated admin user from the session.
 * - Wrapped in React `cache()` so Admin Layout + Page deduplicate to 1 check per request.
 * - Reads verified role directly from Better Auth's HMAC-signed cookieCache (0 extra DB RTTs),
 *   falling back to PostgreSQL only when role is not present on the signed session payload.
 */
export const getAdminSession = cache(async (): Promise<AdminSessionUser | null> => {
  if (isLocalPreviewAuthAllowed()) {
    return readLocalPreviewSession();
  }

  if (!isDatabaseConfigured()) return null;

  try {
    const auth = getAuth();
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });
    if (!session?.user?.id) return null;

    const sessionUser = session.user as {
      id: string;
      email: string;
      name: string;
      role?: string | null;
    };

    if (sessionUser.role === "owner" || sessionUser.role === "admin") {
      return {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
        role: sessionUser.role,
      };
    }

    const db = getDb();
    const dbUser = await db.query.users.findFirst({
      where: eq(schema.users.id, session.user.id),
    });

    if (!dbUser || (dbUser.role !== "owner" && dbUser.role !== "admin")) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
    };
  } catch {
    return null;
  }
});

/**
 * Enforces admin authentication (and optional role check) inside Admin RSC pages.
 * Redirects to /admin/login if unauthenticated.
 */
export async function requireAdminPageSession(
  requiredRole?: "owner" | "admin"
): Promise<AdminSessionUser> {
  const user = await getAdminSession();
  if (!user) {
    redirect("/admin/login");
  }
  if (requiredRole === "owner" && user.role !== "owner") {
    redirect("/admin?error=forbidden");
  }
  return user;
}

/**
 * Enforces admin authentication inside Server Actions and Route Handlers.
 * Throws a typed Authorization error instead of redirecting.
 */
export async function requireAdminApiSession(
  requiredRole?: "owner" | "admin"
): Promise<AdminSessionUser> {
  const user = await getAdminSession();
  if (!user) {
    throw new Error("UNAUTHORIZED: Admin authentication required.");
  }
  if (requiredRole === "owner" && user.role !== "owner") {
    throw new Error("FORBIDDEN: Owner role required for this action.");
  }
  return user;
}
