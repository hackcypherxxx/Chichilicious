import "server-only";
import https from "node:https";
import { logger } from "@/lib/logger";
import { sanitizeHeaderValue } from "@/lib/utils";

const brevoIpv4Agent = new https.Agent({ keepAlive: true, family: 4 });

async function brevoPostJson(
  path: string,
  apiKey: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; text: string }> {
  const bodyStr = JSON.stringify(payload);

  // Preserve standard global fetch in unit tests so test mocks intercept cleanly
  if (process.env.NODE_ENV === "test") {
    const response = await fetch(`${BREVO_API_BASE}${path}`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: bodyStr,
    });
    return {
      ok: response.ok,
      status: response.status,
      text: await response.text(),
    };
  }

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: "api.brevo.com",
        port: 443,
        path: `/v3${path}`,
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "content-length": Buffer.byteLength(bodyStr),
          "api-key": apiKey,
        },
        agent: brevoIpv4Agent,
        family: 4,
        timeout: 15_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error("Brevo API request timed out")));
    req.on("error", reject);
    req.write(bodyStr);
    req.end();
  });
}

export interface BrevoSendEmailParams {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  replyToEmail?: string;
  tags?: string[];
}

export interface BrevoSendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
  simulated?: boolean;
}

export interface BrevoDoiParams {
  email: string;
  fullName?: string;
  listId: number;
  templateId: number;
  redirectionUrl: string;
}

const BREVO_API_BASE = "https://api.brevo.com/v3";

/**
 * Sends a transactional email through Brevo v3 SMTP API with exponential backoff retry.
 * API key is strictly server-side and never exposed to the browser.
 */
export async function sendBrevoTransactionalEmail(
  params: BrevoSendEmailParams
): Promise<BrevoSendResult> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || "info@chichiliciouspuppies.com";
  const senderName = process.env.BREVO_SENDER_NAME || "Chichilicious Puppies";
  const defaultReplyTo = process.env.BREVO_OWNER_EMAIL || "chichiliciouspuppies@gmail.com";

  const cleanSubject = sanitizeHeaderValue(params.subject);
  const cleanToEmail = sanitizeHeaderValue(params.toEmail);
  const cleanToName = params.toName ? sanitizeHeaderValue(params.toName) : undefined;
  const cleanReplyToEmail = sanitizeHeaderValue(params.replyToEmail || defaultReplyTo);

  if (!apiKey) {
    logger.warn("brevo.simulated_send_missing_api_key", {
      to: cleanToEmail,
      subject: cleanSubject,
      tags: params.tags,
    });
    return {
      ok: true,
      messageId: `simulated-${Date.now()}`,
      simulated: true,
    };
  }

  const body = {
    sender: { email: senderEmail, name: senderName },
    to: [{ email: cleanToEmail, ...(cleanToName ? { name: cleanToName } : {}) }],
    replyTo: { email: cleanReplyToEmail, name: senderName },
    subject: cleanSubject,
    htmlContent: params.htmlContent,
    textContent: params.textContent,
    ...(params.tags?.length ? { tags: params.tags } : {}),
  };

  let lastError = "Unknown Brevo API error";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await brevoPostJson("/smtp/email", apiKey, body);

      if (response.ok) {
        let messageId = `brevo-${Date.now()}`;
        try {
          const data = JSON.parse(response.text) as { messageId?: string };
          if (data.messageId) messageId = data.messageId;
        } catch {
          // keep generated fallback id
        }
        return { ok: true, messageId };
      }

      lastError = `HTTP ${response.status}: ${response.text.slice(0, 300)}`;

      // Handle Brevo plan rate limits (429) or transient 5xx with backoff
      if (response.status === 429 || response.status >= 500) {
        const delayMs = 400 * Math.pow(2, attempt - 1);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }

      // 4xx non-rate-limit errors won't succeed on retry
      break;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error contacting Brevo";
      const delayMs = 400 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  logger.error("brevo.send_failed", { to: cleanToEmail, subject: cleanSubject, error: lastError });
  return { ok: false, error: lastError };
}

/**
 * Creates a Double Opt-In contact in Brevo for waitlist/newsletter signups.
 * Separate from transactional mail; never auto-adds inquiry contacts without explicit consent.
 */
export async function createBrevoDoubleOptInContact(
  params: BrevoDoiParams
): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    logger.warn("brevo.doi_simulated_missing_api_key", { email: params.email });
    return { ok: true, simulated: true };
  }

  try {
    const response = await brevoPostJson("/contacts/doubleOptinConfirmation", apiKey, {
      email: sanitizeHeaderValue(params.email),
      attributes: params.fullName ? { FIRSTNAME: sanitizeHeaderValue(params.fullName) } : {},
      includeListIds: [params.listId],
      templateId: params.templateId,
      redirectionUrl: params.redirectionUrl,
    });

    if (response.ok || response.status === 201 || response.status === 204) {
      return { ok: true };
    }

    logger.error("brevo.doi_failed", {
      status: response.status,
      error: response.text.slice(0, 300),
    });
    return { ok: false, error: `Brevo DOI HTTP ${response.status}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    logger.error("brevo.doi_exception", { error: msg });
    return { ok: false, error: msg };
  }
}
