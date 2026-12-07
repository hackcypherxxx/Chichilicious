import "server-only";
import "@/lib/neon-config";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { logger } from "@/lib/logger";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
] as const;

const BANNED_TERMS_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\btea-?cup\b/gi, "compact"],
  [/\bmicro\b/gi, "petite"],
  [/\bpocket\b/gi, "compact"],
];

export const geminiParentDraftSchema = z.object({
  isChihuahua: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  suggestedName: z.string().trim().min(1).max(60),
  coatType: z.enum(["smooth", "long"]),
  coatColor: z.string().trim().min(2).max(80),
  estimatedWeightLbs: z.number().min(3.0).max(7.5),
  bio: z.string().trim().min(20).max(1200),
  altText: z.string().trim().min(12).max(180),
  photoQualityNote: z.string().trim().min(4).max(260),
  breederChecklist: z.array(z.string().trim().min(3).max(140)).min(1).max(4),
});

export type GeminiParentDraft = z.infer<typeof geminiParentDraftSchema>;

export interface AnalyzeParentPhotoInput {
  imageBase64: string;
  mimeType: string;
  hints?: {
    sex?: "male" | "female";
    nameHint?: string;
  };
}

export interface AnalyzeParentPhotoResult {
  draft: GeminiParentDraft;
  model: string;
  latencyMs: number;
  usedFallback: boolean;
}

const CHIHUAHUA_PARENT_SYSTEM_INSTRUCTION = `You are a senior American Chihuahua breed specialist and editorial studio writer for Chichilicious Puppies, an ethical, small-litter home breeder.

Your job is to inspect a single uploaded photograph of an adult breeding Sire (male) or Dam (female) Chihuahua and draft accurate, tasteful, editorial parent profile details so the breeder can review, edit, or approve in seconds.

STRICT ETHICAL & ACCURACY RULES:
1. Describe ONLY what is genuinely observable in the photograph (coat length: smooth vs. long, accurate AKC Chihuahua coat color terminology such as Fawn, Cream, Cream Sable, Chocolate & Tan, Black & Tan, Blue & Tan, Merle, Tri-Color, and visible head structure, expression, or markings).
2. NEVER use unethical size-marketing words: NEVER write "teacup", "tea-cup", "micro", or "pocket". Keep estimatedWeightLbs within healthy adult AKC Chihuahua breed expectations (typically 3.5 to 6.5 lbs).
3. NEVER fabricate verifiable registry or medical facts: NEVER invent AKC registration numbers, show titles, OFA/cardiac/patella clearance results, dates of birth, or pedigree names.
4. If the image is NOT a Chihuahua or NOT a dog (or is too blurry/dark to judge), set isChihuahua=false and confidence="low", and explain clearly in photoQualityNote.
5. Keep bio warm, refined, and concise (2–3 sentences): describe the adult Chihuahua's coat, balanced presence, gentle home-raised temperament, and role in our foundation program.
6. Write WCAG-compliant descriptive altText (60–140 characters) naming the coat type, coat color, and setting visible in the portrait.
7. Suggest a refined, timeless call name tailored to the sex hint (e.g., Lady Margot, Clara, Duchess, Hazel for dams; Arthur, Louis, Sebastian, Theo for sires).
8. Include 2–3 short breederChecklist reminders for facts only the breeder can confirm (exact weight in lbs, AKC registration number, titles, and verified OFA/DNA clearances).`;

const GEMINI_PARENT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isChihuahua: { type: Type.BOOLEAN },
    confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
    suggestedName: { type: Type.STRING },
    coatType: { type: Type.STRING, enum: ["smooth", "long"] },
    coatColor: { type: Type.STRING },
    estimatedWeightLbs: { type: Type.NUMBER },
    bio: { type: Type.STRING },
    altText: { type: Type.STRING },
    photoQualityNote: { type: Type.STRING },
    breederChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "isChihuahua",
    "confidence",
    "suggestedName",
    "coatType",
    "coatColor",
    "estimatedWeightLbs",
    "bio",
    "altText",
    "photoQualityNote",
    "breederChecklist",
  ],
};

function isConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return false;
  if (key.includes("replace-with") || key.includes("your-gemini")) return false;
  return key.length >= 16;
}

function getCascade(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const seen = new Set<string>();
  const list: string[] = [];
  for (const model of [preferred, ...FALLBACK_MODELS]) {
    if (model && !seen.has(model)) {
      seen.add(model);
      list.push(model);
    }
  }
  return list;
}

function shouldFallback(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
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

export function sanitizeGeminiParentDraft(raw: unknown): GeminiParentDraft {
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

  const rawWeight = Number(obj.estimatedWeightLbs);
  const clampedWeight = Number.isFinite(rawWeight)
    ? Math.round(Math.min(7.5, Math.max(3.2, rawWeight)) * 10) / 10
    : 4.8;

  const checklist = Array.isArray(obj.breederChecklist)
    ? obj.breederChecklist
        .map((item) => scrub(item))
        .filter((s) => s.length >= 3)
        .slice(0, 4)
    : [];

  const candidate = {
    isChihuahua: Boolean(obj.isChihuahua),
    confidence:
      obj.confidence === "high" || obj.confidence === "medium" || obj.confidence === "low"
        ? obj.confidence
        : "medium",
    suggestedName: scrub(obj.suggestedName).slice(0, 60) || "Clara",
    coatType: obj.coatType === "long" ? "long" : "smooth",
    coatColor: scrub(obj.coatColor).slice(0, 80) || "Warm Fawn",
    estimatedWeightLbs: clampedWeight,
    bio:
      scrub(obj.bio).slice(0, 1200) ||
      "Beloved home-raised American Chihuahua foundation companion with a balanced silhouette and calm, affectionate temperament.",
    altText:
      scrub(obj.altText).slice(0, 180) ||
      "Adult American Chihuahua parent photographed in soft natural light",
    photoQualityNote:
      scrub(obj.photoQualityNote).slice(0, 260) ||
      "Clear lighting and framing suitable for parent profile.",
    breederChecklist:
      checklist.length > 0
        ? checklist
        : [
            "Confirm exact adult weight (lbs) and sex",
            "Add optional AKC registration #, titles, and verified health clearances",
          ],
  };

  return geminiParentDraftSchema.parse(candidate);
}

export async function analyzeChihuahuaParentPhoto(
  input: AnalyzeParentPhotoInput,
  options?: {
    generateFn?: (params: {
      model: string;
      prompt: string;
      imageBase64: string;
      mimeType: string;
    }) => Promise<string>;
  }
): Promise<AnalyzeParentPhotoResult> {
  if (!options?.generateFn && !isConfigured()) {
    throw new Error(
      "GEMINI_API_KEY is not configured yet. Get a free API key at https://aistudio.google.com/apikey and paste it into GEMINI_API_KEY in your .env file."
    );
  }

  const hintLines: string[] = [];
  if (input.hints?.sex) {
    hintLines.push(`Parent role: ${input.hints.sex === "male" ? "Sire (Male)" : "Dam (Female)"}`);
  }
  if (input.hints?.nameHint) hintLines.push(`Preferred name hint: ${input.hints.nameHint}`);

  const prompt = [
    "Analyze this uploaded adult Chihuahua parent (Sire/Dam) photograph and generate a structured parent profile draft matching the JSON schema.",
    hintLines.length > 0
      ? hintLines.join("\n")
      : "No extra hints provided; rely strictly on visual traits.",
  ].join("\n\n");

  const models = getCascade();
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
            systemInstruction: CHIHUAHUA_PARENT_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: GEMINI_PARENT_RESPONSE_SCHEMA,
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
      const draft = sanitizeGeminiParentDraft(parsedJson);

      return {
        draft,
        model,
        latencyMs: Date.now() - startedAt,
        usedFallback: i > 0,
      };
    } catch (err) {
      lastError = err;
      logger.warn("ai.gemini_parent_attempt_failed", {
        model,
        attempt: i + 1,
        error: err instanceof Error ? err.message : String(err),
      });
      if (!shouldFallback(err) || i === models.length - 1) {
        break;
      }
    }
  }

  const message =
    lastError instanceof Error
      ? lastError.message
      : "Unable to analyze parent photograph with Gemini AI.";
  if (message.toLowerCase().includes("api key not valid") || message.includes("API_KEY_INVALID")) {
    throw new Error(
      "Your GEMINI_API_KEY was rejected by Google AI Studio. Double-check the key in .env and restart the dev server."
    );
  }
  throw new Error(message);
}
