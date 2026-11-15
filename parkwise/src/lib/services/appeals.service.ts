import { db } from "@/lib/db";
import { devDataStore } from "@/lib/mock-data";
import { CreateAppealInput, DecideAppealInput } from "@/lib/validations";
import { getViolationById } from "@/lib/services/violations.service";
import { createAuditLog } from "@/lib/audit";
import { ViolationStatus, AppealStatus } from "@prisma/client";

export async function createAppeal(input: CreateAppealInput, ownerId: string) {
  const violation = await getViolationById(input.violationId);
  if (!violation) {
    throw new Error("Violation not found");
  }

  // Check if appeal is already submitted or decided
  if (violation.appeals && violation.appeals.length > 0) {
    const existing = violation.appeals[0];
    if (existing.status === AppealStatus.PENDING) {
      throw new Error("An appeal is already pending for this violation");
    }
  }

  // Check deadline if dueAt is set
  if (violation.dueAt && new Date() > new Date(violation.dueAt)) {
    throw new Error("The appeal deadline for this violation has passed");
  }

  try {
    const appeal = await db.appeal.create({
      data: {
        violationId: input.violationId,
        ownerId,
        reason: input.reason,
        status: AppealStatus.PENDING,
      },
    });

    await db.violation.update({
      where: { id: input.violationId },
      data: { status: ViolationStatus.APPEALED },
    });

    await createAuditLog({
      actorId: ownerId,
      action: "APPEAL_SUBMITTED",
      entityType: "Appeal",
      entityId: appeal.id,
      newValue: { violationId: input.violationId, reason: input.reason },
      reason: "Owner submitted formal appeal",
    });

    return appeal;
  } catch {
    const newAppeal = {
      id: `app-${Date.now()}`,
      violationId: input.violationId,
      ownerId,
      reason: input.reason,
      status: AppealStatus.PENDING,
      decidedById: null,
      decisionReason: null,
      submittedAt: new Date(),
      decidedAt: null,
    };

    devDataStore.appeals.unshift(newAppeal);

    const target = devDataStore.violations.find((v) => v.id === input.violationId);
    if (target) {
      target.status = ViolationStatus.APPEALED;
      target.updatedAt = new Date();
    }

    devDataStore.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: ownerId,
      action: "APPEAL_SUBMITTED",
      entityType: "Appeal",
      entityId: newAppeal.id,
      previousValueReference: null,
      newValueReference: JSON.stringify({ violationId: input.violationId, reason: input.reason }),
      reason: "Owner submitted formal appeal",
      createdAt: new Date(),
    });

    return newAppeal;
  }
}

export async function decideAppeal(input: DecideAppealInput, deciderId: string) {
  const newViolationStatus =
    input.status === "UPHELD"
      ? ViolationStatus.WAIVED
      : ViolationStatus.WARNING_ISSUED;

  try {
    const appeal = await db.appeal.update({
      where: { id: input.appealId },
      data: {
        status: input.status as AppealStatus,
        decidedById: deciderId,
        decisionReason: input.decisionReason,
        decidedAt: new Date(),
      },
      include: { violation: true },
    });

    await db.violation.update({
      where: { id: appeal.violationId },
      data: { status: newViolationStatus },
    });

    await createAuditLog({
      actorId: deciderId,
      action: "APPEAL_DECISION",
      entityType: "Appeal",
      entityId: input.appealId,
      newValue: { status: input.status, decisionReason: input.decisionReason },
      reason: input.decisionReason,
    });

    return appeal;
  } catch {
    const app = devDataStore.appeals.find((a) => a.id === input.appealId);
    if (!app) throw new Error("Appeal not found");

    app.status = input.status as AppealStatus;
    app.decidedById = deciderId;
    app.decisionReason = input.decisionReason;
    app.decidedAt = new Date();

    const v = devDataStore.violations.find((x) => x.id === app.violationId);
    if (v) {
      v.status = newViolationStatus;
      v.updatedAt = new Date();
    }

    devDataStore.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: deciderId,
      action: "APPEAL_DECISION",
      entityType: "Appeal",
      entityId: input.appealId,
      previousValueReference: JSON.stringify({ status: "PENDING" }),
      newValueReference: JSON.stringify({ status: input.status }),
      reason: input.decisionReason,
      createdAt: new Date(),
    });

    return app;
  }
}

export async function getAppeals() {
  try {
    return await db.appeal.findMany({
      include: {
        violation: {
          include: {
            vehicle: true,
            zone: true,
            violationType: true,
          },
        },
        owner: { select: { id: true, name: true, email: true } },
        decidedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { submittedAt: "desc" },
    });
  } catch {
    return devDataStore.appeals.map((a) => {
      const viol = devDataStore.violations.find((v) => v.id === a.violationId);
      return {
        ...a,
        violation: viol
          ? {
              ...viol,
              vehicle: devDataStore.vehicles.find((veh) => veh.id === viol.vehicleId) ?? null,
              zone: devDataStore.zones.find((z) => z.id === viol.zoneId)!,
              violationType: devDataStore.violationTypes.find((vt) => vt.id === viol.violationTypeId)!,
            }
          : null,
        owner: { id: a.ownerId, name: "Vehicle Owner", email: "student@parkwise.edu" },
        decidedBy: a.decidedById
          ? { id: a.decidedById, name: "Review Officer", email: "reviewer@parkwise.edu" }
          : null,
      };
    });
  }
}

