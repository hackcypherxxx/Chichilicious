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

export const geminiLitterDraftSchema = z.object({
  isChihuahuaLitter: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  suggestedLitterName: z.string().trim().min(2).max(90),
  suggestedStatus: z.enum(["planned", "expecting", "born"]),
  expectedCoatTypes: z.string().trim().min(2).max(120),
  expectedColors: z.string().trim().min(2).max(160),
  notes: z.string().trim().min(20).max(1000),
  altText: z.string().trim().min(12).max(180),
  photoQualityNote: z.string().trim().min(4).max(260),
  breederChecklist: z.array(z.string().trim().min(3).max(140)).min(1).max(4),
});

export type GeminiLitterDraft = z.infer<typeof geminiLitterDraftSchema>;

export interface AnalyzeLitterPhotoInput {
  imageBase64: string;
  mimeType: string;
  hints?: {
    status?: "planned" | "expecting" | "born";
    sireName?: string;
    damName?: string;
  };
}

export interface AnalyzeLitterPhotoResult {
  draft: GeminiLitterDraft;
  model: string;
  latencyMs: number;
  usedFallback: boolean;
}

const CHIHUAHUA_LITTER_SYSTEM_INSTRUCTION = `You are a senior American Chihuahua breed specialist and editorial studio writer for Chichilicious Puppies, an ethical, small-litter home breeder.

Your job is to inspect a single uploaded photograph of a small newborn Chihuahua puppy, littermates, or a breeding pairing and draft tasteful, accurate upcoming-litter listing details so the breeder can review, edit, or publish in seconds.

STRICT ETHICAL & ACCURACY RULES:
1. Describe ONLY what is genuinely observable in the photograph (smooth vs. long coats, accurate AKC Chihuahua color palettes such as Fawn, Cream, Cream Sable, Chocolate & Tan, Chocolate & White, Black & Tan, Blue & Tan, Merle, Tri-Color).
2. NEVER use unethical size-marketing terms: NEVER write "teacup", "tea-cup", "micro", or "pocket".
3. NEVER fabricate verifiable dates or medical/registry claims: NEVER invent exact whelp dates, go-home dates, AKC registration numbers, or veterinary clearance results.
4. If the photo clearly shows newborn or young Chihuahua puppies, suggest status="born"; if it shows an adult dam/sire pairing preview, suggest status="planned" or "expecting" (respecting any breeder status hint).
5. Suggest an elegant, warm editorial litter title (e.g., "Autumn Cream & Fawn Nursery", "Winter Chocolate & White Litter", "Spring Velvet Coat Pairing").
6. Keep notes warm, refined, and concise (2–3 sentences): describe the expected coat/color palette, home-raised early socialization, and how waitlist families receive priority updates.
7. Write WCAG-compliant descriptive altText (60–140 characters) naming the visible Chihuahua puppy(ies), coat color, and setting.
8. Include 2–3 short breederChecklist reminders (confirm sire & dam selection, expected arrival / go-home dates, and waitlist status).`;

const GEMINI_LITTER_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isChihuahuaLitter: { type: Type.BOOLEAN },
    confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
    suggestedLitterName: { type: Type.STRING },
    suggestedStatus: { type: Type.STRING, enum: ["planned", "expecting", "born"] },
    expectedCoatTypes: { type: Type.STRING },
    expectedColors: { type: Type.STRING },
    notes: { type: Type.STRING },
    altText: { type: Type.STRING },
    photoQualityNote: { type: Type.STRING },
    breederChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "isChihuahuaLitter",
    "confidence",
    "suggestedLitterName",
    "suggestedStatus",
    "expectedCoatTypes",
    "expectedColors",
    "notes",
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

export function sanitizeGeminiLitterDraft(raw: unknown): GeminiLitterDraft {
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

  const checklist = Array.isArray(obj.breederChecklist)
    ? obj.breederChecklist
        .map((item) => scrub(item))
        .filter((s) => s.length >= 3)
        .slice(0, 4)
    : [];

  const statusRaw = obj.suggestedStatus;
  const suggestedStatus: "planned" | "expecting" | "born" =
    statusRaw === "born" || statusRaw === "expecting" || statusRaw === "planned"
      ? statusRaw
      : "planned";

  const candidate = {
    isChihuahuaLitter: Boolean(obj.isChihuahuaLitter),
    confidence:
      obj.confidence === "high" || obj.confidence === "medium" || obj.confidence === "low"
        ? obj.confidence
        : "medium",
    suggestedLitterName: scrub(obj.suggestedLitterName).slice(0, 90) || "Seasonal Nursery Pairing",
    suggestedStatus,
    expectedCoatTypes: scrub(obj.expectedCoatTypes).slice(0, 120) || "Smooth & Long Coat",
    expectedColors: scrub(obj.expectedColors).slice(0, 160) || "Cream, Fawn & Chocolate",
    notes:
      scrub(obj.notes).slice(0, 1000) ||
      "Thoughtfully planned home-raised American Chihuahua litter with individualized early socialization and priority waitlist notifications.",
    altText:
      scrub(obj.altText).slice(0, 180) ||
      "Small American Chihuahua puppy photographed in soft natural nursery light",
    photoQualityNote:
      scrub(obj.photoQualityNote).slice(0, 260) ||
      "Clear lighting and framing suitable for upcoming litter showcase.",
    breederChecklist:
      checklist.length > 0
        ? checklist
        : [
            "Confirm Sire & Dam pairing selection",
            "Set expected arrival & estimated go-home dates",
          ],
  };

  return geminiLitterDraftSchema.parse(candidate);
}

export async function analyzeChihuahuaLitterPhoto(
  input: AnalyzeLitterPhotoInput,
  options?: {
    generateFn?: (params: {
      model: string;
      prompt: string;
      imageBase64: string;
      mimeType: string;
    }) => Promise<string>;
  }
): Promise<AnalyzeLitterPhotoResult> {
  if (!options?.generateFn && !isConfigured()) {
    throw new Error(
      "GEMINI_API_KEY is not configured yet. Get a free API key at https://aistudio.google.com/apikey and paste it into GEMINI_API_KEY in your .env file."
    );
  }

  const hintLines: string[] = [];
  if (input.hints?.status) hintLines.push(`Breeder status hint: ${input.hints.status}`);
  if (input.hints?.sireName) hintLines.push(`Sire name: ${input.hints.sireName}`);
  if (input.hints?.damName) hintLines.push(`Dam name: ${input.hints.damName}`);

  const prompt = [
    "Analyze this uploaded Chihuahua upcoming-litter photograph (small puppy, littermates, or pairing preview) and generate a structured upcoming litter draft matching the JSON schema.",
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
            systemInstruction: CHIHUAHUA_LITTER_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: GEMINI_LITTER_RESPONSE_SCHEMA,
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
      const draft = sanitizeGeminiLitterDraft(parsedJson);

      return {
        draft,
        model,
        latencyMs: Date.now() - startedAt,
        usedFallback: i > 0,
      };
    } catch (err) {
      lastError = err;
      logger.warn("ai.gemini_litter_attempt_failed", {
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
      : "Unable to analyze litter photograph with Gemini AI.";
  if (message.toLowerCase().includes("api key not valid") || message.includes("API_KEY_INVALID")) {
    throw new Error(
      "Your GEMINI_API_KEY was rejected by Google AI Studio. Double-check the key in .env and restart the dev server."
    );
  }
  throw new Error(message);
}
