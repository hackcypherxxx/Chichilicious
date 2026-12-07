import "server-only";
import "@/lib/neon-config";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { logger } from "@/lib/logger";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

/**
 * Ordered list of live, fast, free-tier compatible Gemini multimodal models.
 * `gemini-3.5-flash-lite` is prioritized for speed and generous free-tier limits,
 * with automatic fallback to `gemini-3.5-flash`, `gemini-3.1-flash-lite`, and `gemini-3.8-flash`.
 */
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
] as const;

export const geminiPuppyDraftSchema = z.object({
  isChihuahuaPuppy: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  suggestedName: z.string().trim().min(1).max(60),
  coatType: z.enum(["smooth", "long"]),
  coatColor: z.string().trim().min(2).max(80),
  markings: z.string().trim().max(120).nullable(),
  estimatedAgeWeeks: z.number().int().min(4).max(36),
  estimatedAdultWeightMinLbs: z.number().min(3.0).max(7.0),
  estimatedAdultWeightMaxLbs: z.number().min(3.5).max(8.0),
  personalityNotes: z.string().trim().min(20).max(900),
  altText: z.string().trim().min(12).max(180),
  photoCaption: z.string().trim().min(4).max(140),
  photoQualityNote: z.string().trim().min(4).max(260),
  breederChecklist: z.array(z.string().trim().min(3).max(140)).min(1).max(4),
});

export type GeminiPuppyDraft = z.infer<typeof geminiPuppyDraftSchema>;

export interface AnalyzePuppyPhotoInput {
  imageBase64: string;
  mimeType: string;
  hints?: {
    sex?: "male" | "female";
    ageWeeks?: number;
    currentWeightOz?: number;
    nameHint?: string;
  };
}

export interface AnalyzePuppyPhotoResult {
  draft: GeminiPuppyDraft;
  model: string;
  latencyMs: number;
  usedFallback: boolean;
}

const BANNED_TERMS_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\btea-?cup\b/gi, "compact"],
  [/\bmicro\b/gi, "petite"],
  [/\bpocket\b/gi, "compact"],
];

const CHIHUAHUA_SYSTEM_INSTRUCTION = `You are a senior American Chihuahua breed specialist and editorial studio writer for Chichilicious Puppies, an ethical, small-litter home breeder.

Your job is to inspect a single uploaded puppy photograph and draft accurate, tasteful, professional listing details so the breeder can review, edit, or approve in seconds.

STRICT ETHICAL & ACCURACY RULES:
1. Describe ONLY what is genuinely observable in the photograph (coat length: smooth vs. long, accurate AKC Chihuahua coat color terminology such as Fawn, Cream, Cream Sable, Chocolate & Tan, Black & Tan, Blue & Tan, Merle, Tri-Color, and visible white or tan markings).
2. NEVER use misleading or unethical size-marketing words: NEVER write "teacup", "tea-cup", "micro", or "pocket". Always describe adult size within healthy AKC Chihuahua breed expectations (typically 3.5 to 6.0 lbs).
3. NEVER fabricate verifiable medical or registry facts: NEVER invent vaccination dates, veterinary clearances, AKC registration numbers, microchip numbers, dates of birth, or parent names.
4. If the image is NOT a Chihuahua or NOT a dog/puppy (or is too blurry/dark to judge), set isChihuahuaPuppy=false and confidence="low", and explain clearly in photoQualityNote.
5. Keep personalityNotes warm, refined, natural, and concise (2–3 sentences): describe the puppy's visible coat, expression, poise, and readiness for a thoughtful home-raised transition — never robotic or overly salesy.
6. Write WCAG-compliant descriptive altText (60–140 characters) naming the coat type, coat color, markings, and setting visible in the photo.
7. Suggest a refined, timeless companion name (e.g., Clara, Theo, Olive, Milo, Margot, Louie, Hazel, Arthur) tailored to any sex hint provided.
8. Include 2–3 short breederChecklist reminders for facts only the breeder can confirm (such as exact age in weeks, sex, current weight, and sire/dam).`;

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isChihuahuaPuppy: { type: Type.BOOLEAN },
    confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
    suggestedName: { type: Type.STRING },
    coatType: { type: Type.STRING, enum: ["smooth", "long"] },
    coatColor: { type: Type.STRING },
    markings: { type: Type.STRING, nullable: true },
    estimatedAgeWeeks: { type: Type.INTEGER },
    estimatedAdultWeightMinLbs: { type: Type.NUMBER },
    estimatedAdultWeightMaxLbs: { type: Type.NUMBER },
    personalityNotes: { type: Type.STRING },
    altText: { type: Type.STRING },
    photoCaption: { type: Type.STRING },
    photoQualityNote: { type: Type.STRING },
    breederChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "isChihuahuaPuppy",
    "confidence",
    "suggestedName",
    "coatType",
    "coatColor",
    "markings",
    "estimatedAgeWeeks",
    "estimatedAdultWeightMinLbs",
    "estimatedAdultWeightMaxLbs",
    "personalityNotes",
    "altText",
    "photoCaption",
    "photoQualityNote",
    "breederChecklist",
  ],
};

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return false;
  if (key.includes("replace-with") || key.includes("your-gemini")) return false;
  return key.length >= 16;
}

export function getGeminiModelCascade(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const seen = new Set<string>();
  const list: string[] = [];
  for (const model of [preferred, ...GEMINI_FALLBACK_MODELS]) {
    if (model && !seen.has(model)) {
      seen.add(model);
      list.push(model);
    }
  }
  return list;
}

/**
 * Strips any prohibited marketing terminology and clamps adult weight bounds
 * to realistic, healthy Chihuahua standards before returning to the Admin Studio.
 */
export function sanitizeGeminiDraft(raw: unknown): GeminiPuppyDraft {
  const obj = (
    typeof raw === "object" && raw !== null ? { ...(raw as Record<string, unknown>) } : {}
  ) as Record<string, unknown>;

  const scrub = (val: unknown): string => {
    let text = typeof val === "string" ? val.trim() : "";
    for (const [pattern, replacement] of BANNED_TERMS_REPLACEMENTS) {
      text = text.replace(pattern, replacement);
    }
    return text.replace(/\s{2,}/g, " ").trim();
  };

  const rawAgeWeeks = Number(obj.estimatedAgeWeeks);
  const clampedAgeWeeks = Number.isFinite(rawAgeWeeks)
    ? Math.round(Math.min(36, Math.max(4, rawAgeWeeks)))
    : 10;

  const rawMin = Number(obj.estimatedAdultWeightMinLbs);
  const rawMax = Number(obj.estimatedAdultWeightMaxLbs);
  const clampedMin = Number.isFinite(rawMin)
    ? Math.round(Math.min(6.0, Math.max(3.2, rawMin)) * 10) / 10
    : 4.0;
  const clampedMax = Number.isFinite(rawMax)
    ? Math.round(Math.min(7.5, Math.max(clampedMin + 0.5, rawMax)) * 10) / 10
    : Math.round((clampedMin + 1.2) * 10) / 10;

  const rawMarkings = obj.markings;
  const markings =
    typeof rawMarkings === "string" &&
    rawMarkings.trim() &&
    rawMarkings.trim().toLowerCase() !== "none"
      ? scrub(rawMarkings).slice(0, 120)
      : null;

  const checklist = Array.isArray(obj.breederChecklist)
    ? obj.breederChecklist
        .map((item) => scrub(item))
        .filter((s) => s.length >= 3)
        .slice(0, 4)
    : [];

  const candidate = {
    isChihuahuaPuppy: Boolean(obj.isChihuahuaPuppy),
    confidence:
      obj.confidence === "high" || obj.confidence === "medium" || obj.confidence === "low"
        ? obj.confidence
        : "medium",
    suggestedName: scrub(obj.suggestedName).slice(0, 60) || "Willow",
    coatType: obj.coatType === "long" ? "long" : "smooth",
    coatColor: scrub(obj.coatColor).slice(0, 80) || "Warm Fawn",
    markings,
    estimatedAgeWeeks: clampedAgeWeeks,
    estimatedAdultWeightMinLbs: clampedMin,
    estimatedAdultWeightMaxLbs: clampedMax,
    personalityNotes:
      scrub(obj.personalityNotes).slice(0, 900) ||
      "Home-raised Chihuahua puppy with a bright, attentive expression. Breeder to confirm individual temperament notes and veterinary milestones before publishing.",
    altText:
      scrub(obj.altText).slice(0, 180) || "Chihuahua puppy photographed in warm natural daylight",
    photoCaption: scrub(obj.photoCaption).slice(0, 140) || "Chihuahua puppy portrait",
    photoQualityNote:
      scrub(obj.photoQualityNote).slice(0, 260) ||
      "Clear lighting and framing suitable for listing.",
    breederChecklist:
      checklist.length > 0
        ? checklist
        : ["Confirm exact age in weeks and sex", "Verify current weight (oz) and sire/dam pairing"],
  };

  return geminiPuppyDraftSchema.parse(candidate);
}

function shouldFallbackModel(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  // Never fallback on invalid API key / auth failure — fail fast with clear message
  if (
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("permission_denied") ||
    msg.includes("unauthenticated") ||
    msg.includes("401") ||
    msg.includes("403")
  ) {
    return false;
  }
  // Fallback on rate limit (429), model not found (404), overloaded/unavailable (503), truncated JSON, or timeout
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("not found") ||
    msg.includes("404") ||
    msg.includes("503") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("deprecated") ||
    msg.includes("json") ||
    msg.includes("unterminated") ||
    msg.includes("unexpected end")
  );
}

export async function analyzeChihuahuaPuppyPhoto(
  input: AnalyzePuppyPhotoInput,
  options?: {
    generateFn?: (params: {
      model: string;
      prompt: string;
      imageBase64: string;
      mimeType: string;
    }) => Promise<string>;
  }
): Promise<AnalyzePuppyPhotoResult> {
  if (!options?.generateFn && !isGeminiConfigured()) {
    throw new Error(
      "GEMINI_API_KEY is not configured yet. Get a free API key at https://aistudio.google.com/apikey and paste it into GEMINI_API_KEY in your .env file."
    );
  }

  const hintLines: string[] = [];
  if (input.hints?.sex) hintLines.push(`Breeder sex hint: ${input.hints.sex}`);
  if (typeof input.hints?.ageWeeks === "number" && input.hints.ageWeeks > 0) {
    hintLines.push(`Breeder age hint: ${input.hints.ageWeeks} weeks old`);
  }
  if (input.hints?.currentWeightOz) {
    hintLines.push(`Current weight hint: ${input.hints.currentWeightOz} oz`);
  }
  if (input.hints?.nameHint) hintLines.push(`Preferred name hint: ${input.hints.nameHint}`);

  const prompt = [
    "Analyze this uploaded Chihuahua puppy photograph and generate a structured listing draft matching the JSON schema.",
    hintLines.length > 0
      ? hintLines.join("\n")
      : "No extra hints provided; rely strictly on visual traits.",
  ].join("\n\n");

  const models = getGeminiModelCascade();
  const startedAt = Date.now();
  let lastError: unknown;

  const ai = options?.generateFn
    ? null
    : new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  for (let i = 0; i < models.length; i++) {
    const model = models[i]!;
    try {
      let rawText: string;

      if (options?.generateFn) {
        rawText = await options.generateFn({
          model,
          prompt,
          imageBase64: input.imageBase64,
          mimeType: input.mimeType,
        });
      } else {
        const response = await ai!.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                data: input.imageBase64,
                mimeType: input.mimeType,
              },
            },
            prompt,
          ],
          config: {
            systemInstruction: CHIHUAHUA_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: GEMINI_RESPONSE_SCHEMA,
            temperature: 0.25,
            maxOutputTokens: 2048,
          },
        });
        rawText = response.text || "";
      }

      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsedJson = JSON.parse(cleaned) as unknown;
      const draft = sanitizeGeminiDraft(parsedJson);

      return {
        draft,
        model,
        latencyMs: Date.now() - startedAt,
        usedFallback: i > 0,
      };
    } catch (err) {
      lastError = err;
      logger.warn("ai.gemini_model_attempt_failed", {
        model,
        attempt: i + 1,
        error: err instanceof Error ? err.message : String(err),
      });
      if (!shouldFallbackModel(err) || i === models.length - 1) {
        break;
      }
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : "Unable to analyze photograph with Gemini AI.";
  if (message.toLowerCase().includes("api key not valid") || message.includes("API_KEY_INVALID")) {
    throw new Error(
      "Your GEMINI_API_KEY was rejected by Google AI Studio. Double-check the key in .env and restart the dev server."
    );
  }
  throw new Error(message);
}

// =============================================================================
