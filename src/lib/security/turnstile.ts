import "server-only";
import { logger } from "@/lib/logger";

export interface TurnstileVerification {
  ok: boolean;
  reason?: string;
}

/**
 * Verifies Cloudflare Turnstile token server-side.
 * If TURNSTILE_SECRET_KEY is not configured in local dev/test, allows submission
 * while still enforcing the honeypot field. In production, requires TURNSTILE_SECRET_KEY.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<TurnstileVerification> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    if (process.env.APP_ENV === "production") {
      logger.error("turnstile.missing_secret_in_production");
      return { ok: false, reason: "Verification service unavailable." };
    }
    return { ok: true };
  }

  if (!token || token.trim().length === 0) {
    return { ok: false, reason: "Please complete the human verification check." };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secret);
    formData.set("response", token);
    if (remoteIp) formData.set("remoteip", remoteIp);

    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    if (!response.ok) {
      logger.warn("turnstile.http_error", { status: response.status });
      return { ok: false, reason: "Verification check could not be completed. Please try again." };
    }

    const data = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) {
      logger.warn("turnstile.failed", { codes: data["error-codes"] });
      return { ok: false, reason: "Human verification failed. Please retry." };
    }

    return { ok: true };
  } catch (err) {
    logger.error("turnstile.exception", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return { ok: false, reason: "Verification temporarily unavailable." };
  }
}
