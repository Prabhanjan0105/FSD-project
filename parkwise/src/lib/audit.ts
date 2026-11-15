import { db } from "@/lib/db";

type AuditLogInput = {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string;
};

/**
 * Create an append-only audit log entry.
 * Used for every significant state change in the system.
 */
export async function createAuditLog(input: AuditLogInput) {
  return db.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      previousValueReference: input.previousValue
        ? JSON.stringify(input.previousValue)
        : null,
      newValueReference: input.newValue
        ? JSON.stringify(input.newValue)
        : null,
      reason: input.reason,
    },
  });
}

