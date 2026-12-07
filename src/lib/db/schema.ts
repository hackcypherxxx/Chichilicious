import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  real,
  date,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// =============================================================================
// ENUMS
// =============================================================================

export const userRoleEnum = pgEnum("user_role", ["owner", "admin"]);

export const sexEnum = pgEnum("sex", ["male", "female"]);

export const coatTypeEnum = pgEnum("coat_type", ["smooth", "long"]);

export const puppyStatusEnum = pgEnum("puppy_status", [
  "upcoming",
  "available",
  "reserved",
  "placed",
  "archived",
]);

export const litterStatusEnum = pgEnum("litter_status", [
  "planned",
  "expecting",
  "born",
  "placed",
  "archived",
]);

export const mediaResourceTypeEnum = pgEnum("media_resource_type", ["image", "video", "raw"]);

export const mediaDeliveryTypeEnum = pgEnum("media_delivery_type", [
  "upload",
  "authenticated",
  "private",
]);

export const healthRecordTypeEnum = pgEnum("health_record_type", [
  "vaccination",
  "deworming",
  "vet_check",
  "microchip",
  "diagnostic",
  "other",
]);

export const clearanceTestTypeEnum = pgEnum("clearance_test_type", [
  "cardiac",
  "patella",
  "eye",
  "dna_panel",
  "other",
]);

export const documentCategoryEnum = pgEnum("document_category", [
  "registration",
  "health_certificate",
  "health_clearance",
  "contract",
  "vet_record",
  "other",
]);

export const inquiryStatusEnum = pgEnum("inquiry_status", ["new", "contacted", "closed"]);

export const applicationStatusEnum = pgEnum("application_status", [
  "new",
  "contacted",
  "interviewed",
  "approved",
  "waitlisted",
  "matched",
  "declined",
]);

export const placementStatusEnum = pgEnum("placement_status", ["active", "completed", "cancelled"]);

export const contractStatusEnum = pgEnum("contract_status", ["pending", "sent", "signed"]);

export const deliveryMethodEnum = pgEnum("delivery_method", [
  "pickup",
  "ground_transport",
  "in_cabin_escort",
]);

export const emailStatusEnum = pgEnum("email_status", [
  "queued",
  "sent",
  "delivered",
  "bounced",
  "blocked",
  "complaint",
  "failed",
]);

export const doiStatusEnum = pgEnum("doi_status", ["pending", "confirmed", "unsubscribed"]);

// =============================================================================
// USERS & AUTH TABLES (Better Auth compatible + admin RBAC)
// =============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: userRoleEnum("role").notNull().default("admin"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("sessions_token_unique").on(t.token),
    index("sessions_user_id_idx").on(t.userId),
  ]
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)]
);

export const verifications = pgTable("verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// =============================================================================
// MEDIA ASSETS (Cloudinary metadata ONLY — never raw binaries)
// =============================================================================

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: text("public_id").notNull(),
    version: integer("version").notNull().default(1),
    resourceType: mediaResourceTypeEnum("resource_type").notNull().default("image"),
    deliveryType: mediaDeliveryTypeEnum("delivery_type").notNull().default("upload"),
    width: integer("width"),
    height: integer("height"),
    format: text("format").notNull(),
    bytes: integer("bytes").notNull().default(0),
    altText: text("alt_text").notNull(),
    caption: text("caption"),
    credit: text("credit"),
    focalX: real("focal_x").notNull().default(0.5),
    focalY: real("focal_y").notNull().default(0.4),
    perceptualHash: text("perceptual_hash"),
    folder: text("folder").notNull(),
    isRealInventoryPhoto: boolean("is_real_inventory_photo").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("media_assets_public_id_unique").on(t.publicId),
    index("media_assets_perceptual_hash_idx").on(t.perceptualHash),
    index("media_assets_folder_idx").on(t.folder),
  ]
);

// =============================================================================
// PARENTS (Sires & Dams)
// =============================================================================

export const parents = pgTable(
  "parents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    registeredName: text("registered_name"),
    sex: sexEnum("sex").notNull(),
    dob: date("dob"),
    coatType: coatTypeEnum("coat_type").notNull(),
    coatColor: text("coat_color").notNull(),
    weightLbs: real("weight_lbs"),
    akcNumber: text("akc_number"),
    titles: text("titles"),
    bio: text("bio"),
    primaryPhotoId: uuid("primary_photo_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
    isPublished: boolean("is_published").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("parents_slug_unique").on(t.slug),
    index("parents_sex_idx").on(t.sex),
    index("parents_published_idx").on(t.isPublished, t.deletedAt),
  ]
);

// =============================================================================
// LITTERS
// =============================================================================

export const litters = pgTable(
  "litters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    sireId: uuid("sire_id").references(() => parents.id, { onDelete: "restrict" }),
    damId: uuid("dam_id").references(() => parents.id, { onDelete: "restrict" }),
    status: litterStatusEnum("status").notNull().default("planned"),
    whelpDate: date("whelp_date"),
    expectedWhelpDate: date("expected_whelp_date"),
    expectedGoHomeDate: date("expected_go_home_date"),
    expectedCoatTypes: text("expected_coat_types"),
    expectedColors: text("expected_colors"),
    waitlistOpen: boolean("waitlist_open").notNull().default(true),
    notes: text("notes"),
    primaryPhotoId: uuid("primary_photo_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    isPublished: boolean("is_published").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("litters_slug_unique").on(t.slug),
    index("litters_status_idx").on(t.status),
    index("litters_sire_dam_idx").on(t.sireId, t.damId),
  ]
);

// =============================================================================
// PUPPIES
// =============================================================================

export interface WeightLogEntry {
  date: string;
  weightOz: number;
  note?: string;
}

export interface PuppyAiDraftMetadata {
  model: string;
  generatedAt: string;
  approvedAt?: string;
  confidence: "high" | "medium" | "low";
  editedAfterAi?: boolean;
  photoQualityNote?: string;
}

export const puppies = pgTable(
  "puppies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    litterId: uuid("litter_id").references(() => litters.id, { onDelete: "set null" }),
    sireId: uuid("sire_id").references(() => parents.id, { onDelete: "restrict" }),
    damId: uuid("dam_id").references(() => parents.id, { onDelete: "restrict" }),
    sex: sexEnum("sex").notNull(),
    dob: date("dob").notNull(),
    ageWeeks: integer("age_weeks"),
    coatType: coatTypeEnum("coat_type").notNull(),
    coatColor: text("coat_color").notNull(),
    markings: text("markings"),
    currentWeightOz: real("current_weight_oz"),
    expectedAdultWeightMinLbs: real("expected_adult_weight_min_lbs"),
    expectedAdultWeightMaxLbs: real("expected_adult_weight_max_lbs"),
    weightLog: jsonb("weight_log").$type<WeightLogEntry[]>().notNull().default([]),
    personalityNotes: text("personality_notes"),
    status: puppyStatusEnum("status").notNull().default("upcoming"),
    isPublished: boolean("is_published").notNull().default(false),
    feeEnabled: boolean("fee_enabled").notNull().default(false),
    placementFeeCents: integer("placement_fee_cents"),
    depositCents: integer("deposit_cents"),
    microchipNumber: text("microchip_number"),
    goHomeReadyDate: date("go_home_ready_date"),
    videoAssetId: uuid("video_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    aiDraftMetadata: jsonb("ai_draft_metadata").$type<PuppyAiDraftMetadata | null>(),
    isSample: boolean("is_sample").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("puppies_slug_unique").on(t.slug),
    index("puppies_status_idx").on(t.status),
    index("puppies_litter_id_idx").on(t.litterId),
    index("puppies_published_status_idx").on(t.isPublished, t.status, t.deletedAt),
    check(
      "puppies_fee_requires_enabled",
      sql`${t.placementFeeCents} IS NULL OR ${t.feeEnabled} = true`
    ),
    check(
      "puppies_fee_non_negative",
      sql`${t.placementFeeCents} IS NULL OR ${t.placementFeeCents} >= 0`
    ),
    check("puppies_deposit_non_negative", sql`${t.depositCents} IS NULL OR ${t.depositCents} >= 0`),
  ]
);

// =============================================================================
// PUPPY PHOTOS (1:N with uniqueness enforcing NO cross-puppy photo reuse)
// =============================================================================

export const puppyPhotos = pgTable(
  "puppy_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    puppyId: uuid("puppy_id")
      .notNull()
      .references(() => puppies.id, { onDelete: "cascade" }),
    mediaAssetId: uuid("media_asset_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Enforces hard rule: never reuse the same Cloudinary asset across multiple puppy profiles
    uniqueIndex("puppy_photos_media_asset_unique").on(t.mediaAssetId),
    index("puppy_photos_puppy_order_idx").on(t.puppyId, t.sortOrder),
  ]
);

// =============================================================================
// DOCUMENTS (Private by default; served via short-lived signed URLs after auth)
// =============================================================================

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    category: documentCategoryEnum("category").notNull().default("other"),
    puppyId: uuid("puppy_id").references(() => puppies.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references(() => parents.id, { onDelete: "cascade" }),
    mediaAssetId: uuid("media_asset_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "restrict" }),
    isPublic: boolean("is_public").notNull().default(false),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("documents_puppy_idx").on(t.puppyId), index("documents_parent_idx").on(t.parentId)]
);

// =============================================================================
// HEALTH RECORDS (Per-puppy vaccinations, deworming, vet checks, microchip)
// =============================================================================

export const healthRecords = pgTable(
  "health_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    puppyId: uuid("puppy_id")
      .notNull()
      .references(() => puppies.id, { onDelete: "cascade" }),
    recordType: healthRecordTypeEnum("record_type").notNull(),
    title: text("title").notNull(),
    recordDate: date("record_date").notNull(),
    nextDueDate: date("next_due_date"),
    veterinarian: text("veterinarian"),
    notes: text("notes"),
    documentId: uuid("document_id").references(() => documents.id, { onDelete: "set null" }),
    isPublicSummary: boolean("is_public_summary").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("health_records_puppy_date_idx").on(t.puppyId, t.recordDate)]
);

// =============================================================================
// HEALTH CLEARANCES (Per-parent OFA cardiac, patella, eye, DNA panels)
// =============================================================================

export const healthClearances = pgTable(
  "health_clearances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    testType: clearanceTestTypeEnum("test_type").notNull(),
    registry: text("registry").notNull(),
    result: text("result").notNull(),
    certificateNumber: text("certificate_number"),
    testedDate: date("tested_date").notNull(),
    documentId: uuid("document_id").references(() => documents.id, { onDelete: "set null" }),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("health_clearances_parent_idx").on(t.parentId)]
);

// =============================================================================
// INQUIRIES & APPLICATIONS
// =============================================================================

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    puppyId: uuid("puppy_id").references(() => puppies.id, { onDelete: "set null" }),
    litterId: uuid("litter_id").references(() => litters.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    location: text("location"),
    preferredContact: text("preferred_contact").default("email"),
    message: text("message").notNull(),
    status: inquiryStatusEnum("status").notNull().default("new"),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("inquiries_status_created_idx").on(t.status, t.createdAt),
    index("inquiries_puppy_idx").on(t.puppyId),
  ]
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: uuid("inquiry_id").references(() => inquiries.id, { onDelete: "set null" }),
    puppyId: uuid("puppy_id").references(() => puppies.id, { onDelete: "set null" }),
    litterId: uuid("litter_id").references(() => litters.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    cityState: text("city_state").notNull(),
    householdSummary: text("household_summary").notNull(),
    experienceWithChihuahuas: text("experience_with_chihuahuas").notNull(),
    vetReference: text("vet_reference"),
    preferredSex: text("preferred_sex"),
    preferredCoat: text("preferred_coat"),
    timeline: text("timeline"),
    status: applicationStatusEnum("status").notNull().default("new"),
    internalNotes: text("internal_notes"),
    // Reserved for Phase 2 Buyer Portal linking
    buyerUserId: uuid("buyer_user_id"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("applications_status_created_idx").on(t.status, t.createdAt),
    index("applications_puppy_idx").on(t.puppyId),
  ]
);

// =============================================================================
// PLACEMENTS (At most ONE active/completed placement per puppy)
// =============================================================================

export const placements = pgTable(
  "placements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    puppyId: uuid("puppy_id")
      .notNull()
      .references(() => puppies.id, { onDelete: "restrict" }),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    // Reserved for Phase 2 Buyer Portal (health records, photos, invoices)
    buyerUserId: uuid("buyer_user_id"),
    familyName: text("family_name").notNull(),
    familyEmail: text("family_email").notNull(),
    familyPhone: text("family_phone"),
    status: placementStatusEnum("status").notNull().default("active"),
    depositCents: integer("deposit_cents"),
    depositReceivedAt: timestamp("deposit_received_at", { withTimezone: true }),
    totalFeeCents: integer("total_fee_cents"),
    contractStatus: contractStatusEnum("contract_status").notNull().default("pending"),
    goHomeDate: date("go_home_date"),
    deliveryMethod: deliveryMethodEnum("delivery_method").default("pickup"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("placements_one_active_per_puppy")
      .on(t.puppyId)
      .where(sql`${t.status} IN ('active', 'completed')`),
    index("placements_status_idx").on(t.status),
  ]
);

// =============================================================================
// TESTIMONIALS (Consent-verified and admin-approved ONLY)
// =============================================================================

export const testimonials = pgTable(
  "testimonials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    familyName: text("family_name").notNull(),
    location: text("location").notNull(),
    puppyName: text("puppy_name"),
    puppyId: uuid("puppy_id").references(() => puppies.id, { onDelete: "set null" }),
    quote: text("quote").notNull(),
    photoAssetId: uuid("photo_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    consentVerified: boolean("consent_verified").notNull().default(false),
    isApproved: boolean("is_approved").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("testimonials_approved_idx").on(t.isApproved, t.consentVerified, t.deletedAt)]
);

// =============================================================================
// EMAIL LOG (Brevo transactional delivery tracking + webhook sync)
// =============================================================================

export const emailLog = pgTable(
  "email_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientEmail: text("recipient_email").notNull(),
    templateKey: text("template_key").notNull(),
    subject: text("subject").notNull(),
    brevoMessageId: text("brevo_message_id"),
    status: emailStatusEnum("status").notNull().default("queued"),
    errorDetails: text("error_details"),
    retryCount: integer("retry_count").notNull().default(0),
    relatedEntityType: text("related_entity_type"),
    relatedEntityId: uuid("related_entity_id"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("email_log_status_created_idx").on(t.status, t.createdAt),
    index("email_log_brevo_msg_idx").on(t.brevoMessageId),
  ]
);

// =============================================================================
// NEWSLETTER & WAITLIST CONSENTS (Double Opt-In, CAN-SPAM compliant)
// =============================================================================

export const newsletterConsents = pgTable(
  "newsletter_consents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    fullName: text("full_name"),
    listType: text("list_type").notNull().default("waitlist"),
    doubleOptInStatus: doiStatusEnum("double_opt_in_status").notNull().default("pending"),
    consentTimestamp: timestamp("consent_timestamp", { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    consentSource: text("consent_source").notNull().default("website_waitlist"),
    ipHash: text("ip_hash"),
    brevoContactId: text("brevo_contact_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("newsletter_consents_email_list_unique").on(t.email, t.listType)]
);

// =============================================================================
// SITE SETTINGS (Admin-editable business info, credentials, policies, hero)
// =============================================================================

export interface SiteDeliveryOption {
  id: string;
  title: string;
  description: string;
  estimatedCost?: string;
}

export interface SiteSocialLinks {
  instagram?: string;
  facebook?: string;
  youtube?: string;
  tiktok?: string;
}

export const siteSettings = pgTable("site_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique().default("default"),
  businessName: text("business_name").notNull().default("Chichilicious Puppies"),
  tagline: text("tagline").notNull().default("Thoughtfully Raised American Chihuahuas"),
  locationDisplay: text("location_display").notNull().default("[City, State — Owner to Confirm]"),
  phone: text("phone").notNull().default("[Phone Number — Owner to Confirm]"),
  email: text("email").notNull().default("hello@yourdomain.com"),
  responseTime: text("response_time").notNull().default("Within 24 to 48 hours"),
  stateLicenseNumber: text("state_license_number"),
  akcKennelName: text("akc_kennel_name"),
  clubMemberships: text("club_memberships"),
  physicalMailingAddress: text("physical_mailing_address")
    .notNull()
    .default("[Business Name], [Street Address], [City, State ZIP]"),
  defaultDepositCents: integer("default_deposit_cents"),
  placementFeeRangeNote: text("placement_fee_range_note")
    .notNull()
    .default("[Owner to enter transparent placement fee range and deposit amount]"),
  depositTermsSummary: text("deposit_terms_summary")
    .notNull()
    .default(
      "A reservation deposit is accepted only after your application has been approved and we have spoken directly. Deposits apply toward the total placement fee."
    ),
  includedWithPuppy: jsonb("included_with_puppy")
    .$type<string[]>()
    .notNull()
    .default([
      "Comprehensive veterinary wellness examination prior to going home",
      "Age-appropriate core vaccinations and documented deworming schedule",
      "Microchip identification and registration guidance",
      "Written health guarantee and placement agreement",
      "Familiar blanket carrying mother and littermate scent, starter food, and care guide",
      "Lifetime breeder support and return-to-breeder commitment",
    ]),
  deliveryOptions: jsonb("delivery_options")
    .$type<SiteDeliveryOption[]>()
    .notNull()
    .default([
      {
        id: "pickup",
        title: "In-Person Pickup",
        description:
          "Welcome your puppy in person by scheduled appointment after final veterinary clearance.",
      },
      {
        id: "in-cabin",
        title: "In-Cabin Flight Nanny Escort",
        description:
          "Dedicated companion travels in the airplane cabin directly with your puppy to your nearest major airport. We never ship puppies as unaccompanied cargo.",
      },
      {
        id: "ground",
        title: "Private Ground Transport",
        description:
          "Vetted, climate-controlled door-to-door ground courier for regional families when in-person pickup is not possible.",
      },
    ]),
  heroMediaAssetId: uuid("hero_media_asset_id").references(() => mediaAssets.id, {
    onDelete: "set null",
  }),
  heroPhotoCredit: text("hero_photo_credit"),
  legalDisclaimer: text("legal_disclaimer")
    .notNull()
    .default(
      "Note for site owner: Have all legal policies, placement contracts, and health guarantee terms reviewed by a qualified attorney licensed in your state before publishing."
    ),
  healthGuaranteeMd: text("health_guarantee_md"),
  depositPolicyMd: text("deposit_policy_md"),
  deliveryPolicyMd: text("delivery_policy_md"),
  privacyPolicyMd: text("privacy_policy_md"),
  termsMd: text("terms_md"),
  socialLinks: jsonb("social_links").$type<SiteSocialLinks>().notNull().default({}),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// =============================================================================
// AUDIT LOG (Immutable record of status, fee, placement, and publish changes)
// =============================================================================

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    previousValues: jsonb("previous_values"),
    newValues: jsonb("new_values"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_log_entity_idx").on(t.entityType, t.entityId),
    index("audit_log_created_idx").on(t.createdAt),
  ]
);

// =============================================================================
// AI GENERATION LOGS (Tracks Gemini Vision photo-to-listing assistance)
// =============================================================================

export const aiGenerationLogs = pgTable(
  "ai_generation_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email").notNull(),
    puppyId: uuid("puppy_id").references(() => puppies.id, { onDelete: "set null" }),
    model: text("model").notNull(),
    status: text("status").notNull(),
    latencyMs: integer("latency_ms"),
    errorMessage: text("error_message"),
    outputSummary: jsonb("output_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("ai_generation_logs_created_idx").on(t.createdAt),
    index("ai_generation_logs_puppy_idx").on(t.puppyId),
  ]
);
