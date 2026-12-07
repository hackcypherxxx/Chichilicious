import "server-only";
import { getDb, isDatabaseConfigured, schema } from "@/lib/db";
import { getLocalStore } from "@/lib/db/local-store";
import type { AdminSessionUser } from "@/lib/auth/session";
import { logger } from "@/lib/logger";

export interface AuditEntryInput {
  actor: AdminSessionUser;
  action: string;
  entityType: string;
  entityId: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}

export async function recordAuditLog(entry: AuditEntryInput): Promise<void> {
  if (!isDatabaseConfigured()) {
    const store = getLocalStore();
    store.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorId: entry.actor.id,
      actorEmail: entry.actor.email,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      previousValues: entry.previousValues ?? null,
      newValues: entry.newValues ?? null,
      createdAt: new Date(),
    });
    return;
  }

  try {
    const db = getDb();
    await db.insert(schema.auditLog).values({
      actorId: entry.actor.id,
      actorEmail: entry.actor.email,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      previousValues: entry.previousValues ?? null,
      newValues: entry.newValues ?? null,
    });
  } catch (err) {
    logger.error("audit_log.write_failed", {
      action: entry.action,
      entityType: entry.entityType,
      error: err instanceof Error ? err.message : "unknown",
    });
  }
}
