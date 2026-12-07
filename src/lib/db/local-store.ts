import "server-only";
import type {
  PuppyAiDraftMetadata,
  SiteDeliveryOption,
  SiteSocialLinks,
  WeightLogEntry,
} from "@/lib/db/schema";

/**
 * Local Preview / CI Test Store (ONLY used when DATABASE_URL is not configured).
 * All seeded records are explicitly marked isSample: true and NEVER fabricate real
 * credentials, awards, testimonials, or fake available puppies.
 */

export interface LocalMediaAsset {
  id: string;
  publicId: string;
  version: number;
  resourceType: "image" | "video" | "raw";
  deliveryType: "upload" | "authenticated" | "private";
  width: number | null;
  height: number | null;
  format: string;
  bytes: number;
  altText: string;
  caption: string | null;
  credit: string | null;
  focalX: number;
  focalY: number;
  perceptualHash: string | null;
  folder: string;
  isRealInventoryPhoto: boolean;
  isSample: boolean;
  createdAt: Date;
}

export interface LocalParent {
  id: string;
  slug: string;
  name: string;
  registeredName: string | null;
  sex: "male" | "female";
  dob: string | null;
  coatType: "smooth" | "long";
  coatColor: string;
  weightLbs: number | null;
  akcNumber: string | null;
  titles: string | null;
  bio: string | null;
  primaryPhotoId: string | null;
  isActive: boolean;
  isPublished: boolean;
  isSample: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalHealthClearance {
  id: string;
  parentId: string;
  testType: "cardiac" | "patella" | "eye" | "dna_panel" | "other";
  registry: string;
  result: string;
  certificateNumber: string | null;
  testedDate: string;
  documentId: string | null;
  isPublic: boolean;
  createdAt: Date;
}

export interface LocalLitter {
  id: string;
  slug: string;
  name: string;
  sireId: string | null;
  damId: string | null;
  status: "planned" | "expecting" | "born" | "placed" | "archived";
  whelpDate: string | null;
  expectedWhelpDate: string | null;
  expectedGoHomeDate: string | null;
  expectedCoatTypes: string | null;
  expectedColors: string | null;
  waitlistOpen: boolean;
  notes: string | null;
  primaryPhotoId: string | null;
  isPublished: boolean;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalPuppy {
  id: string;
  slug: string;
  name: string;
  litterId: string | null;
  sireId: string | null;
  damId: string | null;
  sex: "male" | "female";
  dob: string;
  ageWeeks?: number | null;
  coatType: "smooth" | "long";
  coatColor: string;
  markings: string | null;
  currentWeightOz: number | null;
  expectedAdultWeightMinLbs: number | null;
  expectedAdultWeightMaxLbs: number | null;
  weightLog: WeightLogEntry[];
  personalityNotes: string | null;
  status: "upcoming" | "available" | "reserved" | "placed" | "archived";
  isPublished: boolean;
  feeEnabled: boolean;
  placementFeeCents: number | null;
  depositCents: number | null;
  microchipNumber: string | null;
  goHomeReadyDate: string | null;
  videoAssetId: string | null;
  aiDraftMetadata?: PuppyAiDraftMetadata | null;
  isSample: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalPuppyPhoto {
  id: string;
  puppyId: string;
  mediaAssetId: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: Date;
}

export interface LocalHealthRecord {
  id: string;
  puppyId: string;
  recordType: "vaccination" | "deworming" | "vet_check" | "microchip" | "diagnostic" | "other";
  title: string;
  recordDate: string;
  nextDueDate: string | null;
  veterinarian: string | null;
  notes: string | null;
  documentId: string | null;
  isPublicSummary: boolean;
  createdAt: Date;
}

export interface LocalDocument {
  id: string;
  title: string;
  category:
    | "registration"
    | "health_certificate"
    | "health_clearance"
    | "contract"
    | "vet_record"
    | "other";
  puppyId: string | null;
  parentId: string | null;
  mediaAssetId: string;
  isPublic: boolean;
  createdAt: Date;
}

export interface LocalInquiry {
  id: string;
  puppyId: string | null;
  litterId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
  preferredContact: string;
  message: string;
  status: "new" | "contacted" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalApplication {
  id: string;
  inquiryId: string | null;
  puppyId: string | null;
  litterId: string | null;
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  householdSummary: string;
  experienceWithChihuahuas: string;
  vetReference: string | null;
  preferredSex: string | null;
  preferredCoat: string | null;
  timeline: string | null;
  status: "new" | "contacted" | "interviewed" | "approved" | "waitlisted" | "matched" | "declined";
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalPlacement {
  id: string;
  puppyId: string;
  applicationId: string | null;
  familyName: string;
  familyEmail: string;
  familyPhone: string | null;
  status: "active" | "completed" | "cancelled";
  depositCents: number | null;
  depositReceivedAt: Date | null;
  totalFeeCents: number | null;
  contractStatus: "pending" | "sent" | "signed";
  goHomeDate: string | null;
  deliveryMethod: "pickup" | "ground_transport" | "in_cabin_escort";
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocalTestimonial {
  id: string;
  familyName: string;
  location: string;
  puppyName: string | null;
  puppyId: string | null;
  quote: string;
  photoAssetId: string | null;
  consentVerified: boolean;
  isApproved: boolean;
  isSample: boolean;
  deletedAt: Date | null;
  createdAt: Date;
}

export interface LocalEmailLog {
  id: string;
  recipientEmail: string;
  templateKey: string;
  subject: string;
  brevoMessageId: string | null;
  status: "queued" | "sent" | "delivered" | "bounced" | "blocked" | "complaint" | "failed";
  errorDetails: string | null;
  retryCount: number;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  sentAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
}

export interface LocalWaitlistConsent {
  id: string;
  email: string;
  fullName: string | null;
  listType: string;
  doubleOptInStatus: "pending" | "confirmed" | "unsubscribed";
  consentTimestamp: Date;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  consentSource: string;
}

export interface LocalSiteSettings {
  id: string;
  key: string;
  businessName: string;
  tagline: string;
  locationDisplay: string;
  phone: string;
  email: string;
  responseTime: string;
  stateLicenseNumber: string | null;
  akcKennelName: string | null;
  clubMemberships: string | null;
  physicalMailingAddress: string;
  defaultDepositCents: number | null;
  placementFeeRangeNote: string;
  depositTermsSummary: string;
  includedWithPuppy: string[];
  deliveryOptions: SiteDeliveryOption[];
  heroMediaAssetId: string | null;
  heroPhotoCredit: string | null;
  legalDisclaimer: string;
  healthGuaranteeMd: string | null;
  depositPolicyMd: string | null;
  deliveryPolicyMd: string | null;
  privacyPolicyMd: string | null;
  termsMd: string | null;
  socialLinks: SiteSocialLinks;
  updatedAt: Date;
}

export interface LocalAuditLog {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: Date;
}

export interface LocalStoreState {
  settings: LocalSiteSettings;
  mediaAssets: LocalMediaAsset[];
  parents: LocalParent[];
  healthClearances: LocalHealthClearance[];
  litters: LocalLitter[];
  puppies: LocalPuppy[];
  puppyPhotos: LocalPuppyPhoto[];
  healthRecords: LocalHealthRecord[];
  documents: LocalDocument[];
  inquiries: LocalInquiry[];
  applications: LocalApplication[];
  placements: LocalPlacement[];
  testimonials: LocalTestimonial[];
  emailLogs: LocalEmailLog[];
  waitlistConsents: LocalWaitlistConsent[];
  auditLogs: LocalAuditLog[];
}

function createInitialLocalStore(): LocalStoreState {
  const now = new Date();
  const sireId = "11111111-1111-4111-8111-111111111111";
  const damId = "22222222-2222-4222-8222-222222222222";
  const litterId = "33333333-3333-4333-8333-333333333333";

  return {
    settings: {
      id: "00000000-0000-4000-8000-000000000001",
      key: "default",
      businessName: "Chichilicious Puppies",
      tagline: "Thoughtfully Raised American Chihuahuas",
      locationDisplay: "[City, State — Owner to Confirm]",
      phone: "[Phone Number — Owner to Confirm]",
      email: "hello@yourdomain.com",
      responseTime: "Within 24 to 48 hours",
      stateLicenseNumber: null,
      akcKennelName: null,
      clubMemberships: null,
      physicalMailingAddress: "[Business Name], [Street Address], [City, State ZIP]",
      defaultDepositCents: null,
      placementFeeRangeNote:
        "[Owner to enter transparent placement fee range and reservation deposit terms in Admin Settings]",
      depositTermsSummary:
        "A reservation deposit is accepted only after your family application has been approved and we have spoken personally. Every deposit applies in full toward the total placement fee.",
      includedWithPuppy: [
        "Comprehensive licensed veterinary wellness examination prior to going home",
        "Age-appropriate core vaccinations and documented deworming schedule",
        "Microchip identification and registration transfer guidance",
        "Written health guarantee and transparent placement agreement",
        "Familiar blanket with mother and littermate scent, starter nutrition, and care manual",
        "Lifetime breeder support and unconditional return-to-breeder commitment",
      ],
      deliveryOptions: [
        {
          id: "pickup",
          title: "In-Person Pickup",
          description:
            "Meet us by appointment to welcome your puppy home after final veterinary clearance.",
        },
        {
          id: "in-cabin",
          title: "In-Cabin Flight Nanny Escort",
          description:
            "A dedicated travel escort accompanies your puppy inside the airplane cabin directly to your nearest major airport. We never ship puppies as unaccompanied cargo.",
        },
        {
          id: "ground",
          title: "Private Ground Transport",
          description:
            "Vetted, climate-controlled door-to-door ground courier for regional families when an in-person visit is not possible.",
        },
      ],
      heroMediaAssetId: null,
      heroPhotoCredit: null,
      legalDisclaimer:
        "Note for breeder owner: Have all legal pages, placement agreements, and health guarantee terms reviewed by a qualified attorney licensed in your state before publishing.",
      healthGuaranteeMd: null,
      depositPolicyMd: null,
      deliveryPolicyMd: null,
      privacyPolicyMd: null,
      termsMd: null,
      socialLinks: {},
      updatedAt: now,
    },
    mediaAssets: [],
    parents: [
      {
        id: sireId,
        slug: "sample-sire-arthur",
        name: "[SAMPLE] Arthur",
        registeredName: null,
        sex: "male",
        dob: "2023-04-12",
        coatType: "smooth",
        coatColor: "Fawn & Cream",
        weightLbs: 4.8,
        akcNumber: null,
        titles: null,
        bio: "Sample parent profile for layout preview only. Add your real sire profiles, portraits, and verified veterinary health clearances in the Admin Dashboard.",
        primaryPhotoId: null,
        isActive: true,
        isPublished: true,
        isSample: true,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: damId,
        slug: "sample-dam-clara",
        name: "[SAMPLE] Clara",
        registeredName: null,
        sex: "female",
        dob: "2023-08-22",
        coatType: "long",
        coatColor: "Cream Sable",
        weightLbs: 5.2,
        akcNumber: null,
        titles: null,
        bio: "Sample parent profile for layout preview only. Add your real dam profiles, portraits, and verified veterinary health clearances in the Admin Dashboard.",
        primaryPhotoId: null,
        isActive: true,
        isPublished: true,
        isSample: true,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    // Never invent fake clearances or credentials
    healthClearances: [],
    litters: [
      {
        id: litterId,
        slug: "sample-upcoming-spring-litter",
        name: "[SAMPLE] Planned Spring Pairing",
        sireId,
        damId,
        status: "planned",
        whelpDate: null,
        expectedWhelpDate: "2027-03-15",
        expectedGoHomeDate: "2027-06-07",
        expectedCoatTypes: "Smooth & Long Coat",
        expectedColors: "Cream, Fawn, Sable",
        waitlistOpen: true,
        notes:
          "Sample planned litter demonstrating the upcoming litters waitlist flow. Replace with your real breeding calendar in Admin → Litters.",
        primaryPhotoId: null,
        isPublished: true,
        isSample: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    // Strictly empty available inventory by default so we NEVER fill the grid with fake dogs!
    puppies: [],
    puppyPhotos: [],
    healthRecords: [],
    documents: [],
    inquiries: [],
    applications: [],
    placements: [],
    // Strictly empty testimonials by default — never fabricate reviews!
    testimonials: [],
    emailLogs: [],
    waitlistConsents: [],
    auditLogs: [],
  };
}

const globalForStore = globalThis as unknown as {
  __chichiliciousLocalStore?: LocalStoreState;
};

export function getLocalStore(): LocalStoreState {
  if (!globalForStore.__chichiliciousLocalStore) {
    globalForStore.__chichiliciousLocalStore = createInitialLocalStore();
  }
  return globalForStore.__chichiliciousLocalStore;
}
