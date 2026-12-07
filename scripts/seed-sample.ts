import "dotenv/config";
import "../src/lib/neon-config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/lib/db/schema";

/**
 * SAMPLE SEED SCRIPT — LOCAL/PREVIEW DEVELOPMENT ONLY.
 * Hard-blocked from running in production.
 * All records are explicitly tagged is_sample = true and prefixed with [SAMPLE]
 * so sample records can NEVER be confused with real available puppies or real credentials.
 */
async function main() {
  if (process.env.APP_ENV === "production" || process.env.NODE_ENV === "production") {
    console.error("REFUSED: Sample seed script must NEVER run in production.");
    process.exit(1);
  }

  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL_UNPOOLED (or DATABASE_URL) is required.");
    process.exit(1);
  }

  const db = drizzle(neon(url), { schema });
  console.info("Seeding clearly labeled SAMPLE development data...");

  await db
    .insert(schema.siteSettings)
    .values({
      key: "default",
      businessName: "Chichilicious Puppies",
      tagline: "Thoughtfully Raised American Chihuahuas",
      locationDisplay: "[City, State — Owner to Confirm]",
      phone: "[Phone Number — Owner to Confirm]",
      email: "hello@yourdomain.com",
      responseTime: "Within 24 to 48 hours",
      placementFeeRangeNote:
        "[Owner to enter transparent placement fee range and reservation deposit terms]",
    })
    .onConflictDoNothing();

  const [sampleSire] = await db
    .insert(schema.parents)
    .values({
      slug: "sample-sire-arthur",
      name: "[SAMPLE] Arthur",
      registeredName: "[SAMPLE] Example Registered Sire Name",
      sex: "male",
      dob: "2023-04-12",
      coatType: "smooth",
      coatColor: "Fawn & Cream",
      weightLbs: 4.8,
      bio: "SAMPLE RECORD FOR DEVELOPMENT PREVIEW ONLY. Replace with your real sire profile and verified documentation in the Admin Dashboard.",
      isActive: true,
      isPublished: true,
      isSample: true,
    })
    .onConflictDoNothing()
    .returning();

  const [sampleDam] = await db
    .insert(schema.parents)
    .values({
      slug: "sample-dam-clara",
      name: "[SAMPLE] Clara",
      registeredName: "[SAMPLE] Example Registered Dam Name",
      sex: "female",
      dob: "2023-08-22",
      coatType: "long",
      coatColor: "Cream Sable",
      weightLbs: 5.2,
      bio: "SAMPLE RECORD FOR DEVELOPMENT PREVIEW ONLY. Replace with your real dam profile and verified health clearances in the Admin Dashboard.",
      isActive: true,
      isPublished: true,
      isSample: true,
    })
    .onConflictDoNothing()
    .returning();

  if (sampleSire && sampleDam) {
    const [sampleLitter] = await db
      .insert(schema.litters)
      .values({
        slug: "sample-spring-litter",
        name: "[SAMPLE] Upcoming Spring Pairing",
        sireId: sampleSire.id,
        damId: sampleDam.id,
        status: "planned",
        expectedWhelpDate: "2027-03-15",
        expectedGoHomeDate: "2027-06-07",
        expectedCoatTypes: "Smooth & Long Coat",
        expectedColors: "Cream, Fawn, Sable",
        waitlistOpen: true,
        notes:
          "SAMPLE LITTER FOR PREVIEW ONLY. Replace with real planned pairings in the Admin Dashboard.",
        isPublished: true,
        isSample: true,
      })
      .onConflictDoNothing()
      .returning();

    if (sampleLitter) {
      await db
        .insert(schema.puppies)
        .values({
          slug: "sample-puppy-hazel",
          name: "[SAMPLE] Hazel",
          litterId: sampleLitter.id,
          sireId: sampleSire.id,
          damId: sampleDam.id,
          sex: "female",
          dob: "2026-09-10",
          coatType: "long",
          coatColor: "Warm Cream",
          markings: "Soft white chest",
          currentWeightOz: 34,
          expectedAdultWeightMinLbs: 4.5,
          expectedAdultWeightMaxLbs: 5.5,
          personalityNotes:
            "SAMPLE PROFILE FOR DEVELOPMENT PREVIEW ONLY. Real puppy photos and profiles must be uploaded by the breeder via the Admin Dashboard.",
          status: "upcoming",
          isPublished: true,
          feeEnabled: false,
          placementFeeCents: null,
          isSample: true,
        })
        .onConflictDoNothing();
    }
  }

  console.info("Sample seed complete. Note: no fake testimonials or credentials were fabricated.");
}

main().catch((err) => {
  console.error("Sample seed failed:", err);
  process.exit(1);
});
