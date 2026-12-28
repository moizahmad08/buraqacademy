import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface AuditLogInput {
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

/**
 * Writes an immutable record to audit_logs for sensitive actions
 * (signups, logins, approvals, rejections, waivers, role/status changes).
 */
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      reason: input.reason ?? null,
      metadataJson: input.metadata ?? undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
