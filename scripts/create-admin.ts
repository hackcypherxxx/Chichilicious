import "dotenv/config";
import "../src/lib/neon-config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/lib/db/schema";

/**
 * Bootstraps the first Owner admin account from environment variables.
 * Idempotent: if the user already exists, does not overwrite their password.
 */
async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const email = process.env.ADMIN_INITIAL_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  const name = process.env.ADMIN_INITIAL_NAME?.trim() || "Breeder Owner";

  if (!url || !email || !password) {
    console.error(
      "Missing required env vars: DATABASE_URL_UNPOOLED/DATABASE_URL, ADMIN_INITIAL_EMAIL, ADMIN_INITIAL_PASSWORD"
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("ADMIN_INITIAL_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const db = drizzle(neon(url), { schema });

  const existing = await db.query.users.findFirst({
    where: eq(schema.users.email, email),
  });

  if (existing) {
    console.info(`Admin user ${email} already exists (id=${existing.id}). Skipping creation.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [created] = await db
    .insert(schema.users)
    .values({
      email,
      name,
      role: "owner",
      emailVerified: true,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to insert admin user.");
  }

  await db.insert(schema.accounts).values({
    userId: created.id,
    accountId: created.id,
    providerId: "credential",
    password: passwordHash,
  });

  // Ensure default site_settings row exists
  await db
    .insert(schema.siteSettings)
    .values({
      key: "default",
      updatedBy: created.id,
    })
    .onConflictDoNothing();

  console.info(`Created initial owner account: ${email} (id=${created.id})`);
}

main().catch((err) => {
  console.error("Failed to create initial admin:", err);
  process.exit(1);
});
