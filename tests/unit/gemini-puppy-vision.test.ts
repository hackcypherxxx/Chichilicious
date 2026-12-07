import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

import {
  analyzeChihuahuaPuppyPhoto,
  getGeminiModelCascade,
  isGeminiConfigured,
  sanitizeGeminiDraft,
} from "@/lib/ai/gemini-puppy-vision";
import {
  analyzeChihuahuaParentPhoto,
  sanitizeGeminiParentDraft,
} from "@/lib/ai/gemini-parent-vision";
import {
  analyzeChihuahuaLitterPhoto,
  sanitizeGeminiLitterDraft,
} from "@/lib/ai/gemini-litter-vision";
import { computeAgeFromDob, computeDobFromWeeks, computeWeeksFromDob } from "@/lib/utils";

describe("Gemini Chihuahua Vision Service", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;

    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  });

  it("prioritizes GEMINI_MODEL with deduplicated fast free-tier fallback models", () => {
    delete process.env.GEMINI_MODEL;
    expect(getGeminiModelCascade()).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.6-flash",
      "gemini-3.7-flash",
      "gemini-3.8-flash",
    ]);

    process.env.GEMINI_MODEL = "gemini-3.5-flash";
    expect(getGeminiModelCascade()).toEqual([
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-3.6-flash",
      "gemini-3.7-flash",
      "gemini-3.8-flash",
    ]);
  });

  it("sanitizes forbidden size-marketing terms and clamps adult weight bounds to healthy breed standards", () => {
    const clean = sanitizeGeminiDraft({
      isChihuahuaPuppy: true,
      confidence: "high",
      suggestedName: "Clara",
      coatType: "long",
      coatColor: "Warm Cream Sable",
      markings: "Soft white chest blaze",
      estimatedAdultWeightMinLbs: 1.5, // unsafe low -> clamped
      estimatedAdultWeightMaxLbs: 2.0, // clamped to min + 0.5
      personalityNotes:
        "This sweet teacup micro pocket Chihuahua puppy looks calm and bright-eyed on warm linen.",
      altText: "Long-coat cream sable Chihuahua puppy resting peacefully in daylight",
      photoCaption: "Morning portrait of Clara",
      photoQualityNote: "Warm natural lighting and crisp eye focus.",
      breederChecklist: ["Confirm date of birth", "Confirm current weight in ounces"],
    });

    expect(clean.personalityNotes).not.toMatch(/\b(teacup|tea-cup|micro|pocket)\b/i);
    expect(clean.estimatedAdultWeightMinLbs).toBeGreaterThanOrEqual(3.2);
    expect(clean.estimatedAdultWeightMaxLbs).toBeGreaterThanOrEqual(
      clean.estimatedAdultWeightMinLbs + 0.5
    );
    expect(clean.coatType).toBe("long");
    expect(clean.suggestedName).toBe("Clara");
  });

  it("automatically falls back to the next free-tier model on 429 quota limits", async () => {
    delete process.env.GEMINI_MODEL;
    const triedModels: string[] = [];

    const result = await analyzeChihuahuaPuppyPhoto(
      {
        imageBase64: Buffer.from("fake-jpeg").toString("base64"),
        mimeType: "image/jpeg",
        hints: { sex: "female" },
      },
      {
        generateFn: async ({ model }) => {
          triedModels.push(model);
          if (model === "gemini-3.5-flash-lite") {
            throw new Error("429 RESOURCE_EXHAUSTED: free tier quota exceeded");
          }
          return JSON.stringify({
            isChihuahuaPuppy: true,
            confidence: "high",
            suggestedName: "Hazel",
            coatType: "smooth",
            coatColor: "Fawn & White",
            markings: "White socks and chest",
            estimatedAdultWeightMinLbs: 4.2,
            estimatedAdultWeightMaxLbs: 5.4,
            personalityNotes:
              "Poised fawn smooth-coat Chihuahua puppy photographed in soft daylight with bright, attentive eyes.",
            altText: "Fawn and white smooth-coat Chihuahua puppy seated on linen",
            photoCaption: "Fawn smooth-coat portrait",
            photoQualityNote: "Sharp focus and even natural light.",
            breederChecklist: ["Confirm date of birth", "Attach sire and dam"],
          });
        },
      }
    );

    expect(triedModels).toEqual(["gemini-3.5-flash-lite", "gemini-3.5-flash"]);
    expect(result.model).toBe("gemini-3.5-flash");
    expect(result.usedFallback).toBe(true);
    expect(result.draft.suggestedName).toBe("Hazel");
  });

  it("fails fast on invalid API keys without retrying fallback models", async () => {
    const triedModels: string[] = [];
    await expect(
      analyzeChihuahuaPuppyPhoto(
        {
          imageBase64: Buffer.from("fake-jpeg").toString("base64"),
          mimeType: "image/jpeg",
        },
        {
          generateFn: async ({ model }) => {
            triedModels.push(model);
            throw new Error("API_KEY_INVALID: API key not valid");
          },
        }
      )
    ).rejects.toThrow(/GEMINI_API_KEY was rejected/i);

    expect(triedModels).toEqual(["gemini-3.5-flash-lite"]);
  });

  it("detects missing GEMINI_API_KEY cleanly", async () => {
    delete process.env.GEMINI_API_KEY;
    expect(isGeminiConfigured()).toBe(false);
    await expect(
      analyzeChihuahuaPuppyPhoto({
        imageBase64: Buffer.from("fake-jpeg").toString("base64"),
        mimeType: "image/jpeg",
      })
    ).rejects.toThrow(/GEMINI_API_KEY is not configured/i);
  });

  it("computes and formats puppy age accurately in weeks old", () => {
    const fixedNow = new Date("2026-12-06T12:00:00Z");
    const dob10w = computeDobFromWeeks(10, fixedNow);
    expect(computeWeeksFromDob(dob10w, fixedNow)).toBe(10);
    expect(computeAgeFromDob(dob10w, fixedNow)).toBe("10 weeks old");

    const dob24w = computeDobFromWeeks(24, fixedNow);
    expect(computeWeeksFromDob(dob24w, fixedNow)).toBe(24);
    expect(computeAgeFromDob(dob24w, fixedNow)).toBe("24 weeks old");
  });

  it("sanitizes and validates Gemini parent (Sire/Dam) drafts cleanly", async () => {
    const clean = sanitizeGeminiParentDraft({
      isChihuahua: true,
      confidence: "high",
      suggestedName: "Lady Margot",
      coatType: "long",
      coatColor: "Cream Sable",
      estimatedWeightLbs: 1.8, // clamped to >= 3.2
      bio: "Refined teacup micro cream sable dam with balanced silhouette and calm demeanor.",
      altText: "Long-coat cream sable adult Chihuahua dam seated in natural light",
      photoQualityNote: "Crisp lighting and natural framing.",
      breederChecklist: ["Confirm adult weight (lbs)", "Add verified OFA clearances"],
    });

    expect(clean.bio).not.toMatch(/\b(teacup|micro|pocket)\b/i);
    expect(clean.estimatedWeightLbs).toBeGreaterThanOrEqual(3.2);
    expect(clean.coatType).toBe("long");

    const res = await analyzeChihuahuaParentPhoto(
      {
        imageBase64: Buffer.from("fake-parent-jpeg").toString("base64"),
        mimeType: "image/jpeg",
        hints: { sex: "male" },
      },
      {
        generateFn: async () =>
          JSON.stringify({
            isChihuahua: true,
            confidence: "high",
            suggestedName: "Arthur",
            coatType: "smooth",
            coatColor: "Fawn",
            estimatedWeightLbs: 4.9,
            bio: "Poised fawn smooth-coat sire raised in our home with gentle, steady temperament.",
            altText: "Smooth-coat fawn adult Chihuahua sire standing in warm sunlit room",
            photoQualityNote: "Balanced daylight and clear profile.",
            breederChecklist: ["Verify AKC registration #", "Log cardiac & patella clearances"],
          }),
      }
    );

    expect(res.draft.suggestedName).toBe("Arthur");
    expect(res.draft.coatType).toBe("smooth");
    expect(res.draft.estimatedWeightLbs).toBe(4.9);
  });

  it("sanitizes and validates Gemini upcoming litter drafts cleanly", async () => {
    const clean = sanitizeGeminiLitterDraft({
      isChihuahuaLitter: true,
      confidence: "high",
      suggestedLitterName: "Winter Chocolate & Cream Nursery",
      suggestedStatus: "born",
      expectedCoatTypes: "Smooth & Long Coat",
      expectedColors: "Chocolate & White, Cream",
      notes: "Adorable teacup micro newborn puppies thriving inside our quiet home nursery.",
      altText: "Small chocolate and white Chihuahua puppy resting on woven linen",
      photoQualityNote: "Warm natural daylight with clear visibility of markings.",
      breederChecklist: ["Confirm Sire & Dam", "Set estimated go-home date"],
    });

    expect(clean.notes).not.toMatch(/\b(teacup|micro|pocket)\b/i);
    expect(clean.suggestedStatus).toBe("born");

    const res = await analyzeChihuahuaLitterPhoto(
      {
        imageBase64: Buffer.from("fake-litter-jpeg").toString("base64"),
        mimeType: "image/jpeg",
        hints: { status: "expecting", sireName: "Arthur", damName: "Clara" },
      },
      {
        generateFn: async () =>
          JSON.stringify({
            isChihuahuaLitter: true,
            confidence: "high",
            suggestedLitterName: "Spring Cream & Fawn Pairing",
            suggestedStatus: "expecting",
            expectedCoatTypes: "Smooth & Long Coat",
            expectedColors: "Cream, Fawn, Sable",
            notes:
              "Thoughtfully planned pairing between Arthur and Clara with priority waitlist notice.",
            altText: "Small cream Chihuahua puppy resting calmly in warm nursery light",
            photoQualityNote: "Clear framing suitable for upcoming litters showcase.",
            breederChecklist: ["Confirm expected arrival date", "Confirm waitlist status"],
          }),
      }
    );

    expect(res.draft.suggestedLitterName).toBe("Spring Cream & Fawn Pairing");
    expect(res.draft.suggestedStatus).toBe("expecting");
    expect(res.draft.expectedCoatTypes).toBe("Smooth & Long Coat");
  });
});
