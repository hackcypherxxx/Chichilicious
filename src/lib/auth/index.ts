import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import bcrypt from "bcryptjs";
import { getDb, schema } from "@/lib/db";
import { getSiteUrl } from "@/lib/site-url";

let cachedAuth: ReturnType<typeof createAuthInstance> | null = null;

function collectTrustedOrigins(baseURL: string, isProd: boolean): string[] {
  const candidates = [
    baseURL,
    process.env.BETTER_AUTH_URL,
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//, "")}`
      : undefined,
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`
      : undefined,
    ...(isProd ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"]),
  ];

  const origins = new Set<string>();
  for (const raw of candidates) {
    if (!raw?.trim()) continue;
    try {
      origins.add(new URL(raw.trim()).origin);
    } catch {
      // ignore invalid URL candidate
    }
  }
  return Array.from(origins);
}

function createAuthInstance() {
  const db = getDb();
  const isProd = process.env.NODE_ENV === "production";
  const configuredSecret = process.env.AUTH_SECRET?.trim();
  if (isProd && (!configuredSecret || configuredSecret.length < 32)) {
    throw new Error("AUTH_SECRET must be configured with at least 32 characters in production.");
  }

  const baseURL = process.env.BETTER_AUTH_URL?.trim() || getSiteUrl();
  const trustedOrigins = collectTrustedOrigins(baseURL, isProd);
  const useSecureCookies = isProd && baseURL.startsWith("https://");

  return betterAuth({
    secret: configuredSecret || "dev-only-fallback-secret-must-be-32-chars-minimum",
    baseURL,
    trustedOrigins,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true, // Admin-only: public self-registration is disabled
      minPasswordLength: 8,
      password: {
        hash: async (password) => bcrypt.hash(password, 12),
        verify: async ({ hash, password }) => bcrypt.compare(password, hash),
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh daily
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    advanced: {
      database: {
        generateId: "uuid",
      },
      useSecureCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: useSecureCookies,
        path: "/",
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "admin",
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuthInstance();
  }
  return cachedAuth;
}
