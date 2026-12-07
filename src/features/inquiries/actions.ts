"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import {
  publicInquirySchema,
  publicApplicationSchema,
  waitlistSignupSchema,
} from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import {
  createInquiryRecord,
  dispatchInquiryEmailsAsync,
  dispatchApplicationEmailsAsync,
  createApplicationRecord,
  recordWaitlistDoubleOptIn,
  dispatchWaitlistDoiAsync,
} from "./service";
import { invalidateCacheTags } from "@/lib/cache";
import { logger } from "@/lib/logger";

export interface ActionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "127.0.0.1";
}

export async function submitPublicInquiryAction(rawInput: unknown): Promise<ActionResult> {
  const ip = await getClientIp();
  const rl = await checkRateLimit("public_form", ip);
  if (!rl.allowed) {
    return {
      ok: false,
      message: "You have sent several messages recently. Please wait a few minutes and try again.",
    };
  }

  const parsed = publicInquirySchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      message: "Please check the highlighted fields below.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  if (data.website && data.website.length > 0) {
    // Silent discard for honeypot bots
    return { ok: true, message: "Thank you for reaching out." };
  }

  const turnstile = await verifyTurnstileToken(data.turnstileToken, ip);
  if (!turnstile.ok) {
    return { ok: false, message: turnstile.reason || "Human verification failed." };
  }

  try {
    // Step 1: Always persist to Postgres FIRST so inquiries are never lost if email fails
    const saved = await createInquiryRecord({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone || undefined,
      location: data.location || undefined,
      preferredContact: data.preferredContact,
      puppyId: data.puppyId || undefined,
      litterId: data.litterId || undefined,
      message: data.message,
      clientIp: ip,
    });
    invalidateCacheTags("inquiries", "admin-dashboard");

    // Step 2: Dispatch transactional emails asynchronously via Next.js after()
    after(async () => {
      try {
        await dispatchInquiryEmailsAsync({
          inquiryId: saved.id,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone || undefined,
          puppyName: saved.puppyName,
          message: data.message,
        });
      } catch (err) {
        logger.error("inquiry.async_email_failed", {
          inquiryId: saved.id,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    });

    return {
      ok: true,
      message:
        "Thank you for your inquiry. Your message has been received, and we will reply personally soon.",
    };
  } catch (err) {
    logger.error("inquiry.create_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      message: "We could not save your message right now. Please try again or email us directly.",
    };
  }
}

export async function submitPublicApplicationAction(rawInput: unknown): Promise<ActionResult> {
  const ip = await getClientIp();
  const rl = await checkRateLimit("public_form", ip);
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Too many submissions in a short period. Please try again shortly.",
    };
  }

  const parsed = publicApplicationSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      message: "Please review the required application fields below.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  if (data.website && data.website.length > 0) {
    return { ok: true, message: "Thank you for applying." };
  }

  const turnstile = await verifyTurnstileToken(data.turnstileToken, ip);
  if (!turnstile.ok) {
    return { ok: false, message: turnstile.reason || "Human verification failed." };
  }

  try {
    const saved = await createApplicationRecord({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      cityState: data.cityState,
      puppyId: data.puppyId || undefined,
      litterId: data.litterId || undefined,
      householdSummary: data.householdSummary,
      experienceWithChihuahuas: data.experienceWithChihuahuas,
      vetReference: data.vetReference || undefined,
      preferredSex: data.preferredSex,
      preferredCoat: data.preferredCoat,
      timeline: data.timeline || undefined,
    });
    invalidateCacheTags("inquiries", "admin-dashboard");

    // Only record waitlist opt-in if explicitly checked (never automatic)
    let consentId: string | undefined;
    if (data.waitlistOptIn) {
      const consent = await recordWaitlistDoubleOptIn({
        email: data.email,
        fullName: data.fullName,
        listType: "waitlist",
        consentSource: "application_form_opt_in",
        clientIp: ip,
      });
      consentId = consent.id;
    }

    after(async () => {
      try {
        await dispatchApplicationEmailsAsync({
          applicationId: saved.id,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          cityState: data.cityState,
          puppyName: saved.puppyName,
          householdSummary: data.householdSummary,
          experienceWithChihuahuas: data.experienceWithChihuahuas,
          preferredSex: data.preferredSex,
          preferredCoat: data.preferredCoat,
          timeline: data.timeline || undefined,
        });
        if (consentId) {
          await dispatchWaitlistDoiAsync({
            consentId,
            email: data.email,
            fullName: data.fullName,
          });
        }
      } catch (err) {
        logger.error("application.async_email_failed", {
          applicationId: saved.id,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    });

    return {
      ok: true,
      message:
        "Your family application has been submitted. We review every application personally and will follow up to schedule a conversation.",
    };
  } catch (err) {
    logger.error("application.create_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      message: "We could not save your application right now. Please try again shortly.",
    };
  }
}

export async function submitWaitlistSignupAction(rawInput: unknown): Promise<ActionResult> {
  const ip = await getClientIp();
  const rl = await checkRateLimit("public_form", ip);
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Too many requests right now. Please wait a few minutes.",
    };
  }

  const parsed = waitlistSignupSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Please enter a valid email and confirm consent.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  if (data.website && data.website.length > 0) {
    return { ok: true, message: "Please check your inbox to confirm your subscription." };
  }

  const turnstile = await verifyTurnstileToken(data.turnstileToken, ip);
  if (!turnstile.ok) {
    return { ok: false, message: turnstile.reason || "Human verification failed." };
  }

  try {
    const saved = await recordWaitlistDoubleOptIn({
      email: data.email,
      fullName: data.fullName || undefined,
      listType: data.listType,
      consentSource: "website_waitlist_form",
      clientIp: ip,
    });
    invalidateCacheTags("inquiries", "admin-dashboard");

    after(async () => {
      try {
        await dispatchWaitlistDoiAsync({
          consentId: saved.id,
          email: data.email,
          fullName: data.fullName || undefined,
        });
      } catch (err) {
        logger.error("waitlist.async_email_failed", {
          consentId: saved.id,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    });

    return {
      ok: true,
      message:
        "Thank you. Please check your inbox to confirm your email address (double opt-in) for upcoming litter announcements.",
    };
  } catch (err) {
    logger.error("waitlist.signup_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      message: "We could not process your waitlist request right now. Please try again.",
    };
  }
}
