import { z } from "zod";

const BANNED_SIZE_TERMS = /\b(teacup|tea-cup|micro|pocket)\b/i;

export const noBannedMarketingTerms = (label: string) =>
  z
    .string()
    .refine(
      (val) => !BANNED_SIZE_TERMS.test(val),
      `${label} must not use misleading size marketing terms ("teacup", "micro", or "pocket"). Describe expected adult weight honestly.`
    );

export const puppyStatusSchema = z.enum([
  "upcoming",
  "available",
  "reserved",
  "placed",
  "archived",
]);
export const sexSchema = z.enum(["male", "female"]);
export const coatTypeSchema = z.enum(["smooth", "long"]);
export const litterStatusSchema = z.enum(["planned", "expecting", "born", "placed", "archived"]);
export const applicationStatusSchema = z.enum([
  "new",
  "contacted",
  "interviewed",
  "approved",
  "waitlisted",
  "matched",
  "declined",
]);
export const deliveryMethodSchema = z.enum(["pickup", "ground_transport", "in_cabin_escort"]);

export const weightLogEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
  weightOz: z.number().positive().max(320),
  note: z.string().max(160).optional(),
});

export const aiDraftMetadataSchema = z
  .object({
    model: z.string().trim().max(100),
    generatedAt: z.string().trim().max(64),
    approvedAt: z.string().trim().max(64).optional(),
    confidence: z.enum(["high", "medium", "low"]),
    editedAfterAi: z.boolean().optional(),
    photoQualityNote: z.string().trim().max(300).optional(),
  })
  .optional()
  .nullable();

export const puppyFormSchema = z
  .object({
    name: z.string().trim().min(1, "Puppy name is required").max(80),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens")
      .max(90)
      .optional(),
    sex: sexSchema,
    dob: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid internal date format")
      .optional(),
    ageWeeks: z.coerce.number().int().min(0).max(260).optional().nullable(),
    coatType: coatTypeSchema,
    coatColor: z.string().trim().min(1, "Coat color is required").max(80),
    markings: z.string().trim().max(120).optional().nullable(),
    litterId: z.string().uuid().optional().nullable(),
    sireId: z.string().uuid().optional().nullable(),
    damId: z.string().uuid().optional().nullable(),
    currentWeightOz: z.coerce.number().positive().max(320).optional().nullable(),
    expectedAdultWeightMinLbs: z.coerce.number().min(2).max(12).optional().nullable(),
    expectedAdultWeightMaxLbs: z.coerce.number().min(2).max(15).optional().nullable(),
    weightLog: z.array(weightLogEntrySchema).default([]),
    personalityNotes: noBannedMarketingTerms("Personality notes").max(2500).optional().nullable(),
    status: puppyStatusSchema,
    isPublished: z.boolean().default(false),
    feeEnabled: z.boolean().default(false),
    placementFeeCents: z.coerce.number().int().min(0).max(2_500_000).optional().nullable(),
    depositCents: z.coerce.number().int().min(0).max(1_000_000).optional().nullable(),
    microchipNumber: z.string().trim().max(64).optional().nullable(),
    goHomeReadyDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable()
      .or(z.literal("")),
    aiDraftMetadata: aiDraftMetadataSchema,
  })
  .superRefine((data, ctx) => {
    if (
      data.feeEnabled &&
      (data.placementFeeCents === null || data.placementFeeCents === undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["placementFeeCents"],
        message: "Enter a placement fee amount when fee display is enabled.",
      });
    }
    if (
      data.expectedAdultWeightMinLbs &&
      data.expectedAdultWeightMaxLbs &&
      data.expectedAdultWeightMinLbs > data.expectedAdultWeightMaxLbs
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedAdultWeightMaxLbs"],
        message: "Maximum expected adult weight must be greater than or equal to minimum.",
      });
    }
  });

export const parentFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  registeredName: z.string().trim().max(140).optional().nullable(),
  sex: sexSchema,
  coatType: coatTypeSchema,
  coatColor: z.string().trim().min(1, "Coat color is required").max(80),
  weightLbs: z.coerce.number().min(2).max(15).optional().nullable(),
  akcNumber: z.string().trim().max(60).optional().nullable(),
  titles: z.string().trim().max(160).optional().nullable(),
  bio: noBannedMarketingTerms("Parent biography").max(3000).optional().nullable(),
  isActive: z.boolean().default(true),
  isPublished: z.boolean().default(false),
});

export const litterFormSchema = z.object({
  name: z.string().trim().min(2, "Litter name is required").max(120),
  sireId: z.string().uuid().optional().nullable(),
  damId: z.string().uuid().optional().nullable(),
  status: litterStatusSchema,
  whelpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  expectedWhelpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  expectedGoHomeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  expectedCoatTypes: z.string().trim().max(120).optional().nullable(),
  expectedColors: z.string().trim().max(160).optional().nullable(),
  waitlistOpen: z.boolean().default(true),
  notes: noBannedMarketingTerms("Litter notes").max(2000).optional().nullable(),
  isPublished: z.boolean().default(false),
});

export const healthRecordSchema = z.object({
  puppyId: z.string().uuid(),
  recordType: z.enum(["vaccination", "deworming", "vet_check", "microchip", "diagnostic", "other"]),
  title: z.string().trim().min(2).max(140),
  recordDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nextDueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  veterinarian: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isPublicSummary: z.boolean().default(true),
});

export const healthClearanceSchema = z.object({
  parentId: z.string().uuid(),
  testType: z.enum(["cardiac", "patella", "eye", "dna_panel", "other"]),
  registry: z.string().trim().min(2).max(80),
  result: z.string().trim().min(2).max(120),
  certificateNumber: z.string().trim().max(80).optional().nullable(),
  testedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isPublic: z.boolean().default(true),
});

export const placementFormSchema = z.object({
  puppyId: z.string().uuid(),
  applicationId: z.string().uuid().optional().nullable(),
  familyName: z.string().trim().min(2, "Family name is required").max(120),
  familyEmail: z.string().trim().email("Valid family email required"),
  familyPhone: z.string().trim().max(40).optional().nullable(),
  status: z.enum(["active", "completed", "cancelled"]).default("active"),
  depositCents: z.coerce.number().int().min(0).optional().nullable(),
  depositReceivedAt: z.string().optional().nullable(),
  totalFeeCents: z.coerce.number().int().min(0).optional().nullable(),
  contractStatus: z.enum(["pending", "sent", "signed"]).default("pending"),
  goHomeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  deliveryMethod: deliveryMethodSchema.default("pickup"),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const publicInquirySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  preferredContact: z.enum(["email", "phone", "either"]).default("email"),
  puppyId: z.string().uuid().optional().or(z.literal("")),
  litterId: z.string().uuid().optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(15, "Please share a brief note about your home and what drew you to our Chihuahuas.")
    .max(3000),
  // Anti-spam fields
  website: z.string().max(0, "Spam submission rejected").optional().default(""),
  turnstileToken: z.string().optional().default(""),
});

export const publicApplicationSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required").max(160),
  phone: z.string().trim().min(7, "Phone number is required").max(40),
  cityState: z.string().trim().min(2, "City and state are required").max(120),
  puppyId: z.string().uuid().optional().or(z.literal("")),
  litterId: z.string().uuid().optional().or(z.literal("")),
  householdSummary: z
    .string()
    .trim()
    .min(20, "Please tell us about your household, daily schedule, and any children or other pets.")
    .max(2500),
  experienceWithChihuahuas: z
    .string()
    .trim()
    .min(10, "Please share your experience with Chihuahuas or small companion breeds.")
    .max(2000),
  vetReference: z.string().trim().max(300).optional().or(z.literal("")),
  preferredSex: z.enum(["male", "female", "no_preference"]).default("no_preference"),
  preferredCoat: z.enum(["smooth", "long", "no_preference"]).default("no_preference"),
  timeline: z.string().trim().max(160).optional().or(z.literal("")),
  // Explicit separate marketing consent (NEVER auto-added)
  waitlistOptIn: z.boolean().optional().default(false),
  website: z.string().max(0, "Spam submission rejected").optional().default(""),
  turnstileToken: z.string().optional().default(""),
});

export const waitlistSignupSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(160),
  fullName: z.string().trim().max(120).optional().or(z.literal("")),
  listType: z.enum(["waitlist", "newsletter"]).default("waitlist"),
  explicitConsent: z
    .boolean()
    .refine((v) => v === true, "Please confirm you wish to receive email updates."),
  website: z.string().max(0, "Spam submission rejected").optional().default(""),
  turnstileToken: z.string().optional().default(""),
});

export const testimonialFormSchema = z.object({
  familyName: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(100),
  puppyName: z.string().trim().max(80).optional().nullable(),
  quote: z.string().trim().min(20).max(1500),
  consentVerified: z.boolean(),
  isApproved: z.boolean(),
});

export const mediaUploadConfirmSchema = z.object({
  publicId: z.string().trim().min(3).max(260),
  version: z.coerce.number().int().positive(),
  resourceType: z.enum(["image", "video", "raw"]).default("image"),
  deliveryType: z.enum(["upload", "authenticated", "private"]).default("upload"),
  width: z.coerce.number().int().positive().optional().nullable(),
  height: z.coerce.number().int().positive().optional().nullable(),
  format: z.string().trim().min(1).max(20),
  bytes: z.coerce.number().int().nonnegative(),
  altText: z.string().trim().min(5, "Descriptive alt text is required (min 5 characters)").max(300),
  caption: z.string().trim().max(300).optional().nullable(),
  credit: z.string().trim().max(160).optional().nullable(),
  focalX: z.coerce.number().min(0).max(1).default(0.5),
  focalY: z.coerce.number().min(0).max(1).default(0.4),
  perceptualHash: z.string().trim().max(128).optional().nullable(),
  folder: z.string().trim().min(1).max(200),
  isRealInventoryPhoto: z.boolean().default(true),
  puppyId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional(),
  litterId: z.string().uuid().optional(),
});

export const siteSettingsFormSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(180),
  locationDisplay: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(4).max(60),
  email: z.string().trim().email(),
  responseTime: z.string().trim().min(2).max(120),
  stateLicenseNumber: z.string().trim().max(80).optional().nullable(),
  akcKennelName: z.string().trim().max(120).optional().nullable(),
  clubMemberships: z.string().trim().max(300).optional().nullable(),
  physicalMailingAddress: z.string().trim().min(5).max(240),
  defaultDepositCents: z.coerce.number().int().min(0).optional().nullable(),
  placementFeeRangeNote: z.string().trim().max(300),
  depositTermsSummary: z.string().trim().max(1500),
  legalDisclaimer: z.string().trim().max(1500),
  heroPhotoCredit: z.string().trim().max(160).optional().nullable(),
});

export const adminClientEmailSchema = z.object({
  recipientEmail: z.string().trim().email("Please enter a valid recipient email address").max(160),
  recipientName: z.string().trim().min(1, "Recipient name is required").max(120),
  subject: z.string().trim().min(3, "Subject line is required").max(180),
  body: z.string().trim().min(10, "Please write a message before sending").max(6000),
  templateKey: z.string().trim().min(2).max(60).default("custom_message"),
  calloutNote: z.string().trim().max(1200).optional().nullable(),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaPath: z.string().trim().max(240).optional().nullable(),
  applicationId: z.string().uuid().optional().nullable(),
  inquiryId: z.string().uuid().optional().nullable(),
  updateApplicationStatusTo: applicationStatusSchema.optional().nullable(),
});
