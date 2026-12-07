import "server-only";
import "@/lib/neon-config";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cachedDb: NeonHttpDatabase<typeof schema> | null = null;

const PLACEHOLDER_PATTERNS = [
  "user:password@ep-pooler",
  "user:password@ep-direct",
  "replace-with",
  "your-neon-host",
];

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (PLACEHOLDER_PATTERNS.some((p) => url.includes(p))) {
    return false;
  }
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

/**
 * Returns the pooled Neon serverless Drizzle client.
 * Fails fast if DATABASE_URL is missing when invoked on a live database path.
 */
export function getDb(): NeonHttpDatabase<typeof schema> {
  if (cachedDb) return cachedDb;

  const url = process.env.DATABASE_URL;
  if (!url || !isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL is not configured with a real PostgreSQL connection string. Copy .env.example to .env.local and provide your Neon pooled connection string."
    );
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}

export { schema };
