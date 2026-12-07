import { describe, it, expect } from "vitest";
import { CLIENT_EMAIL_TEMPLATES, getClientEmailTemplate } from "@/lib/brevo/client-templates";
import { renderApplicationReceivedEmail, renderBrandedCustomEmail } from "@/lib/brevo/templates";
import {
  adminClientEmailSchema,
  parentFormSchema,
  puppyFormSchema,
} from "@/lib/validation/schemas";

describe("Adoption Email Studio & CRUD Validation", () => {
  it("provides both premade adoption templates and a custom manual template", () => {
    const premade = CLIENT_EMAIL_TEMPLATES.filter((t) => t.category === "Premade");
    const custom = CLIENT_EMAIL_TEMPLATES.filter((t) => t.category === "Custom");

    expect(premade.length).toBeGreaterThanOrEqual(6);
    expect(custom.length).toBe(1);

    const approvedDraft = getClientEmailTemplate("application_approved").buildDraft({
      clientName: "Elena Brooks",
      puppyName: "Olive",
      businessName: "Chichilicious Puppies",
    });
    expect(approvedDraft.subject).toContain("Olive");
    expect(approvedDraft.body).toContain("Dear Elena,");
    expect(approvedDraft.calloutNote.length).toBeGreaterThan(10);

    const customDraft = getClientEmailTemplate("custom_message").buildDraft({
      clientName: "Marcus Reed",
    });
    expect(customDraft.body).toContain("Dear Marcus,");
  });

  it("renders professional HTML and plain-text adoption confirmation and custom emails", async () => {
    const received = await renderApplicationReceivedEmail({
      familyName: "Elena Brooks",
      cityState: "Austin, TX",
      puppyName: "Olive",
      preferredSex: "female",
      preferredCoat: "smooth",
      timeline: "Within 2 months",
      responseTime: "Within 24 hours",
      siteUrl: "https://chichilicious.vercel.app",
      physicalAddress: "Austin, TX",
    });

    expect(received.subject).toContain("Olive");
    expect(received.html).toContain("chichi");
    expect(received.html).toMatch(/email-crest-v1\.png|chichi-email-mark\.png/);
    expect(received.html).toContain("#111111");
    expect(received.html).toContain("chichiliciouspuppies@gmail.com");
    expect(received.html).toContain("Elena Brooks");
    expect(received.html).toContain("Austin, TX");
    expect(received.text).toContain("Olive");

    const custom = await renderBrandedCustomEmail({
      subject: "Video Call Tomorrow",
      body: "Dear Elena,\n\nWe would love to introduce you to Olive tomorrow at 3 PM.\n\nWarmly,\nChichilicious Puppies",
      calloutNote: "We will send the FaceTime link 10 minutes ahead.",
      ctaLabel: "Explore Puppies",
      ctaUrl: "https://chichilicious.vercel.app/puppies",
      physicalAddress: "Austin, TX",
    });

    expect(custom.html).toContain("Video Call Tomorrow");
    expect(custom.html).toContain("FaceTime link");
    expect(custom.html).toContain("https://chichilicious.vercel.app/puppies");
    expect(custom.text).toContain("Dear Elena");
  });

  it("validates admin custom emails and allows parent/puppy forms without date of birth", () => {
    const emailCheck = adminClientEmailSchema.safeParse({
      recipientEmail: "elena@example.com",
      recipientName: "Elena Brooks",
      subject: "Application Approved",
      body: "Dear Elena, we are excited to approve your adoption application.",
      templateKey: "application_approved",
    });
    expect(emailCheck.success).toBe(true);

    const parentCheck = parentFormSchema.safeParse({
      name: "Lady Margot",
      sex: "female",
      coatType: "smooth",
      coatColor: "Cream Sable",
      weightLbs: 4.6,
      isActive: true,
      isPublished: true,
    });
    expect(parentCheck.success).toBe(true);

    const puppyCheck = puppyFormSchema.safeParse({
      name: "Olive",
      sex: "female",
      ageWeeks: 10,
      coatType: "smooth",
      coatColor: "Fawn & White",
      status: "available",
      isPublished: true,
      feeEnabled: false,
    });
    expect(puppyCheck.success).toBe(true);
  });
});
