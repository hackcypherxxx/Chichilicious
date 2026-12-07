import { describe, it, expect, vi, afterEach } from "vitest";
import {
  puppyFormSchema,
  publicInquirySchema,
  waitlistSignupSchema,
} from "@/lib/validation/schemas";
import { computeAgeFromDob, escapeHtml, sanitizeHeaderValue } from "@/lib/utils";

vi.mock("server-only", () => ({}));

describe("Validation, Terminology Guardrails, and Email Sanitization", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects misleading 'teacup', 'micro', and 'pocket' marketing terms", () => {
    const res = puppyFormSchema.safeParse({
      name: "Luna",
      sex: "female",
      dob: "2026-09-01",
      coatType: "long",
      coatColor: "Cream",
      personalityNotes: "Sweet tiny teacup puppy ready soon.",
      status: "available",
      isPublished: true,
      feeEnabled: false,
    });
    expect(res.success).toBe(false);
  });

  it("requires a placement fee amount when feeEnabled is true", () => {
    const res = puppyFormSchema.safeParse({
      name: "Milo",
      sex: "male",
      dob: "2026-09-01",
      coatType: "smooth",
      coatColor: "Fawn",
      status: "available",
      isPublished: true,
      feeEnabled: true,
      placementFeeCents: null,
    });
    expect(res.success).toBe(false);
  });

  it("rejects honeypot bot submissions on public inquiry form", () => {
    const res = publicInquirySchema.safeParse({
      fullName: "Bot User",
      email: "bot@example.com",
      message: "Automated spam submission with enough characters to pass length check.",
      website: "https://spam.example",
    });
    expect(res.success).toBe(false);
  });

  it("requires explicit consent checkbox on waitlist double opt-in", () => {
    const res = waitlistSignupSchema.safeParse({
      email: "family@example.com",
      explicitConsent: false,
    });
    expect(res.success).toBe(false);
  });

  it("computes accurate puppy age from DOB dynamically", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(computeAgeFromDob("2026-09-22", now)).toBe("10 weeks old");
    expect(computeAgeFromDob("2025-12-01", now)).toBe("52 weeks old");
    expect(computeAgeFromDob("2023-12-01", now)).toBe("3 years old");
  });

  it("sanitizes header injection and HTML entities for Brevo emails", () => {
    expect(sanitizeHeaderValue("Hello\r\nBcc: attacker@evil.com")).toBe(
      "Hello Bcc: attacker@evil.com"
    );
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("handles Brevo API failure gracefully without throwing so inquiries are never lost", async () => {
    process.env.BREVO_API_KEY = "test-key-mocked";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Service Unavailable", { status: 400 })
    );

    const { sendBrevoTransactionalEmail } = await import("@/lib/brevo/client");
    const result = await sendBrevoTransactionalEmail({
      toEmail: "family@example.com",
      subject: "Test",
      htmlContent: "<p>Hello</p>",
      textContent: "Hello",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain("HTTP 400");
    delete process.env.BREVO_API_KEY;
  });
});
