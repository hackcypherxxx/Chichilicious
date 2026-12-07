import "server-only";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import { hashIdentifier } from "@/lib/security/rate-limit";
import { getSiteSettings } from "@/features/site/service";
import { getSiteUrl } from "@/lib/site-url";
import {
  renderApplicationReceivedEmail,
  renderInquiryAutoReplyEmail,
  renderOwnerNewInquiryEmail,
  renderWaitlistConfirmationEmail,
} from "@/lib/brevo/templates";
import { sendAndLogTransactionalEmail } from "@/lib/brevo/service";
import { createBrevoDoubleOptInContact } from "@/lib/brevo/client";

export async function createInquiryRecord(input: {
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  preferredContact?: string;
  puppyId?: string;
  litterId?: string;
  message: string;
  clientIp?: string;
}): Promise<{ id: string; puppyName?: string }> {
  const ipHash = input.clientIp ? hashIdentifier(input.clientIp) : null;
  let puppyName: string | undefined;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const id = crypto.randomUUID();
    const now = new Date();
    const puppy = input.puppyId ? store.puppies.find((p) => p.id === input.puppyId) : undefined;
    puppyName = puppy?.name;

    store.inquiries.unshift({
      id,
      puppyId: input.puppyId || null,
      litterId: input.litterId || null,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone || null,
      location: input.location || null,
      preferredContact: input.preferredContact || "email",
      message: input.message,
      status: "new",
      createdAt: now,
      updatedAt: now,
    });
    return { id, puppyName };
  }

  const db = getDb();
  if (input.puppyId) {
    const p = await db.query.puppies.findFirst({ where: eq(schema.puppies.id, input.puppyId) });
    puppyName = p?.name;
  }

  const [created] = await db
    .insert(schema.inquiries)
    .values({
      puppyId: input.puppyId || null,
      litterId: input.litterId || null,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone || null,
      location: input.location || null,
      preferredContact: input.preferredContact || "email",
      message: input.message,
      status: "new",
      ipHash,
    })
    .returning({ id: schema.inquiries.id });

  if (!created) throw new Error("Failed to save inquiry.");
  return { id: created.id, puppyName };
}

export async function dispatchInquiryEmailsAsync(params: {
  inquiryId: string;
  fullName: string;
  email: string;
  phone?: string;
  puppyName?: string;
  message: string;
}): Promise<void> {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();
  const ownerEmail =
    process.env.BREVO_OWNER_EMAIL?.trim() ||
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    (settings.email && !settings.email.includes("[")
      ? settings.email
      : "chichiliciouspuppies@gmail.com");
  const physicalAddress = settings.physicalMailingAddress;

  const autoReply = await renderInquiryAutoReplyEmail({
    familyName: params.fullName,
    puppyName: params.puppyName,
    responseTime: settings.responseTime,
    siteUrl,
    physicalAddress,
    businessName: settings.businessName,
    contactEmail: ownerEmail,
  });

  const ownerNotif = await renderOwnerNewInquiryEmail({
    familyName: params.fullName,
    familyEmail: params.email,
    familyPhone: params.phone,
    puppyName: params.puppyName,
    message: params.message,
    adminUrl: `${siteUrl}/admin/inquiries`,
    physicalAddress,
    businessName: settings.businessName,
    contactEmail: ownerEmail,
  });

  await Promise.allSettled([
    sendAndLogTransactionalEmail({
      recipientEmail: params.email,
      recipientName: params.fullName,
      templateKey: "inquiry_auto_reply",
      subject: autoReply.subject,
      htmlContent: autoReply.html,
      textContent: autoReply.text,
      replyToEmail: ownerEmail,
      relatedEntityType: "inquiry",
      relatedEntityId: params.inquiryId,
    }),
    sendAndLogTransactionalEmail({
      recipientEmail: ownerEmail,
      recipientName: settings.businessName,
      templateKey: "owner_new_inquiry",
      subject: ownerNotif.subject,
      htmlContent: ownerNotif.html,
      textContent: ownerNotif.text,
      replyToEmail: params.email,
      relatedEntityType: "inquiry",
      relatedEntityId: params.inquiryId,
    }),
  ]);
}

export async function dispatchApplicationEmailsAsync(params: {
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  puppyName?: string;
  householdSummary: string;
  experienceWithChihuahuas: string;
  preferredSex?: string;
  preferredCoat?: string;
  timeline?: string;
}): Promise<void> {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();
  const ownerEmail =
    process.env.BREVO_OWNER_EMAIL?.trim() ||
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    (settings.email && !settings.email.includes("[")
      ? settings.email
      : "chichiliciouspuppies@gmail.com");
  const physicalAddress = settings.physicalMailingAddress;

  const clientConfirmation = await renderApplicationReceivedEmail({
    familyName: params.fullName,
    cityState: params.cityState,
    puppyName: params.puppyName,
    preferredSex: params.preferredSex,
    preferredCoat: params.preferredCoat,
    timeline: params.timeline,
    responseTime: settings.responseTime,
    siteUrl,
    physicalAddress,
    businessName: settings.businessName,
    contactEmail: ownerEmail,
  });

  const ownerAlert = await renderOwnerNewInquiryEmail({
    familyName: params.fullName,
    familyEmail: params.email,
    familyPhone: params.phone,
    cityState: params.cityState,
    puppyName: params.puppyName,
    message: params.householdSummary,
    experience: params.experienceWithChihuahuas,
    isApplication: true,
    adminUrl: `${siteUrl}/admin/inquiries`,
    physicalAddress,
    businessName: settings.businessName,
    contactEmail: ownerEmail,
  });

  await Promise.allSettled([
    sendAndLogTransactionalEmail({
      recipientEmail: params.email,
      recipientName: params.fullName,
      templateKey: "application_received",
      subject: clientConfirmation.subject,
      htmlContent: clientConfirmation.html,
      textContent: clientConfirmation.text,
      replyToEmail: ownerEmail,
      relatedEntityType: "application",
      relatedEntityId: params.applicationId,
    }),
    sendAndLogTransactionalEmail({
      recipientEmail: ownerEmail,
      recipientName: settings.businessName,
      templateKey: "owner_new_application",
      subject: ownerAlert.subject,
      htmlContent: ownerAlert.html,
      textContent: ownerAlert.text,
      replyToEmail: params.email,
      relatedEntityType: "application",
      relatedEntityId: params.applicationId,
    }),
  ]);
}

export async function createApplicationRecord(input: {
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  puppyId?: string;
  litterId?: string;
  householdSummary: string;
  experienceWithChihuahuas: string;
  vetReference?: string;
  preferredSex?: string;
  preferredCoat?: string;
  timeline?: string;
}): Promise<{ id: string; puppyName?: string }> {
  let puppyName: string | undefined;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const id = crypto.randomUUID();
    const now = new Date();
    const puppy = input.puppyId ? store.puppies.find((p) => p.id === input.puppyId) : undefined;
    puppyName = puppy?.name;

    store.applications.unshift({
      id,
      inquiryId: null,
      puppyId: input.puppyId || null,
      litterId: input.litterId || null,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      cityState: input.cityState,
      householdSummary: input.householdSummary,
      experienceWithChihuahuas: input.experienceWithChihuahuas,
      vetReference: input.vetReference || null,
      preferredSex: input.preferredSex || null,
      preferredCoat: input.preferredCoat || null,
      timeline: input.timeline || null,
      status: "new",
      internalNotes: null,
      createdAt: now,
      updatedAt: now,
    });
    return { id, puppyName };
  }

  const db = getDb();
  if (input.puppyId) {
    const p = await db.query.puppies.findFirst({ where: eq(schema.puppies.id, input.puppyId) });
    puppyName = p?.name;
  }

  const [created] = await db
    .insert(schema.applications)
    .values({
      puppyId: input.puppyId || null,
      litterId: input.litterId || null,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      cityState: input.cityState,
      householdSummary: input.householdSummary,
      experienceWithChihuahuas: input.experienceWithChihuahuas,
      vetReference: input.vetReference || null,
      preferredSex: input.preferredSex || null,
      preferredCoat: input.preferredCoat || null,
      timeline: input.timeline || null,
      status: "new",
    })
    .returning({ id: schema.applications.id });

  if (!created) throw new Error("Failed to save application.");
  return { id: created.id, puppyName };
}

export async function recordWaitlistDoubleOptIn(input: {
  email: string;
  fullName?: string;
  listType: "waitlist" | "newsletter";
  consentSource: string;
  clientIp?: string;
}): Promise<{ id: string }> {
  const email = input.email.toLowerCase().trim();
  const ipHash = input.clientIp ? hashIdentifier(input.clientIp) : null;
  let id: string;

  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    const existing = store.waitlistConsents.find(
      (w) => w.email === email && w.listType === input.listType
    );
    if (existing) {
      id = existing.id;
      existing.doubleOptInStatus = "pending";
      existing.consentTimestamp = new Date();
    } else {
      id = crypto.randomUUID();
      store.waitlistConsents.unshift({
        id,
        email,
        fullName: input.fullName || null,
        listType: input.listType,
        doubleOptInStatus: "pending",
        consentTimestamp: new Date(),
        confirmedAt: null,
        unsubscribedAt: null,
        consentSource: input.consentSource,
      });
    }
  } else {
    const db = getDb();
    const [row] = await db
      .insert(schema.newsletterConsents)
      .values({
        email,
        fullName: input.fullName || null,
        listType: input.listType,
        doubleOptInStatus: "pending",
        consentTimestamp: new Date(),
        consentSource: input.consentSource,
        ipHash,
      })
      .onConflictDoUpdate({
        target: [schema.newsletterConsents.email, schema.newsletterConsents.listType],
        set: {
          fullName: input.fullName || null,
          doubleOptInStatus: "pending",
          consentTimestamp: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning({ id: schema.newsletterConsents.id });
    if (!row) throw new Error("Failed to store waitlist consent.");
    id = row.id;
  }

  return { id };
}

export async function dispatchWaitlistDoiAsync(params: {
  consentId: string;
  email: string;
  fullName?: string;
}): Promise<void> {
  const siteUrl = getSiteUrl();
  const settings = await getSiteSettings();
  const listId = Number(process.env.BREVO_WAITLIST_LIST_ID || "1");
  const templateId = Number(process.env.BREVO_DOI_TEMPLATE_ID || "1");

  await createBrevoDoubleOptInContact({
    email: params.email,
    fullName: params.fullName,
    listId,
    templateId,
    redirectionUrl: `${siteUrl}/upcoming-litters?confirmed=1`,
  });

  const mail = await renderWaitlistConfirmationEmail({
    familyName: params.fullName,
    siteUrl,
    unsubscribeUrl: `${siteUrl}/api/waitlist/unsubscribe?email=${encodeURIComponent(params.email)}`,
    physicalAddress: settings.physicalMailingAddress,
  });

  await sendAndLogTransactionalEmail({
    recipientEmail: params.email,
    recipientName: params.fullName,
    templateKey: "waitlist_confirmation",
    subject: mail.subject,
    htmlContent: mail.html,
    textContent: mail.text,
    relatedEntityType: "newsletter_consent",
    relatedEntityId: params.consentId,
  });
}
