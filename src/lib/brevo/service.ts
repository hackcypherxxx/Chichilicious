import "server-only";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { sendBrevoTransactionalEmail } from "./client";
import { logger } from "@/lib/logger";

export interface LoggedEmailRequest {
  recipientEmail: string;
  recipientName?: string;
  templateKey: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  replyToEmail?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

/**
 * Records an outbound email in `email_log` BEFORE attempting delivery via Brevo,
 * then updates the row with `sent` + messageId or `failed` + error details.
 * Inquiries and applications are never blocked or rolled back if email fails.
 */
export async function sendAndLogTransactionalEmail(req: LoggedEmailRequest): Promise<{
  ok: boolean;
  emailLogId?: string;
  messageId?: string;
  error?: string;
}> {
  let logId: string | undefined;

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const [inserted] = await db
        .insert(schema.emailLog)
        .values({
          recipientEmail: req.recipientEmail,
          templateKey: req.templateKey,
          subject: req.subject,
          status: "queued",
          relatedEntityType: req.relatedEntityType,
          relatedEntityId: req.relatedEntityId,
        })
        .returning({ id: schema.emailLog.id });
      logId = inserted?.id;
    } catch (err) {
      logger.error("email_log.insert_failed", {
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  const sendRes = await sendBrevoTransactionalEmail({
    toEmail: req.recipientEmail,
    toName: req.recipientName,
    subject: req.subject,
    htmlContent: req.htmlContent,
    textContent: req.textContent,
    replyToEmail: req.replyToEmail,
    tags: [req.templateKey],
  });

  if (isDatabaseConfigured() && logId) {
    try {
      const db = getDb();
      if (sendRes.ok) {
        await db
          .update(schema.emailLog)
          .set({
            status: "sent",
            brevoMessageId: sendRes.messageId,
            sentAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.emailLog.id, logId));
      } else {
        await db
          .update(schema.emailLog)
          .set({
            status: "failed",
            errorDetails: sendRes.error || "Unknown Brevo delivery error",
            retryCount: 3,
            updatedAt: new Date(),
          })
          .where(eq(schema.emailLog.id, logId));
      }
    } catch (err) {
      logger.error("email_log.update_failed", {
        logId,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  return {
    ok: sendRes.ok,
    emailLogId: logId,
    messageId: sendRes.messageId,
    error: sendRes.error,
  };
}
