import { db } from "@/lib/db";
import { devDataStore, MockEvidenceFile } from "@/lib/mock-data";
import {
  CreateViolationInput,
  CreateReviewInput,
  normalizePlate,
} from "@/lib/validations";
import { canTransition } from "@/lib/violations/state-machine";
import { findVehicleByPlate } from "@/lib/services/vehicles.service";
import { createAuditLog } from "@/lib/audit";
import { ViolationStatus, ReviewAction } from "@prisma/client";

export interface ViolationFilter {
  status?: ViolationStatus;
  zoneId?: string;
  reporterId?: string;
  vehicleId?: string;
  search?: string;
}

export async function getViolations(filter?: ViolationFilter) {
  try {
    return await db.violation.findMany({
      where: {
        status: filter?.status,
        zoneId: filter?.zoneId,
        reporterId: filter?.reporterId,
        vehicleId: filter?.vehicleId,
        plateInput: filter?.search
          ? { contains: filter.search, mode: "insensitive" }
          : undefined,
      },
      include: {
        vehicle: true,
        zone: true,
        violationType: true,
        reporter: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
        evidenceFiles: true,
        reviews: true,
        appeals: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    let list = devDataStore.violations;
    if (filter?.status) list = list.filter((v) => v.status === filter.status);
    if (filter?.zoneId) list = list.filter((v) => v.zoneId === filter.zoneId);
    if (filter?.reporterId) list = list.filter((v) => v.reporterId === filter.reporterId);
    if (filter?.vehicleId) list = list.filter((v) => v.vehicleId === filter.vehicleId);
    if (filter?.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        (v) =>
          (v.plateInput && v.plateInput.toLowerCase().includes(s)) ||
          (v.notes && v.notes.toLowerCase().includes(s))
      );
    }

    return list.map((v) => ({
      ...v,
      vehicle: devDataStore.vehicles.find((veh) => veh.id === v.vehicleId) ?? null,
      zone: devDataStore.zones.find((z) => z.id === v.zoneId)!,
      violationType: devDataStore.violationTypes.find((vt) => vt.id === v.violationTypeId)!,
      reporter: { id: v.reporterId, name: "Staff Member", email: "officer@parkwise.edu" },
      reviewer: v.reviewerId
        ? { id: v.reviewerId, name: "Reviewer", email: "reviewer@parkwise.edu" }
        : null,
      evidenceFiles: v.evidenceFiles ?? [],
      reviews: devDataStore.reviews.filter((r) => r.violationId === v.id),
      appeals: devDataStore.appeals.filter((a) => a.violationId === v.id),
    }));
  }
}

export async function getViolationById(id: string) {
  try {
    return await db.violation.findUnique({
      where: { id },
      include: {
        vehicle: true,
        zone: true,
        violationType: true,
        reporter: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
        evidenceFiles: true,
        reviews: {
          include: { reviewer: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
        appeals: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
            decidedBy: { select: { id: true, name: true } },
          },
          orderBy: { submittedAt: "desc" },
        },
      },
    });
  } catch {
    const v = devDataStore.violations.find((x) => x.id === id);
    if (!v) return null;
    return {
      ...v,
      vehicle: devDataStore.vehicles.find((veh) => veh.id === v.vehicleId) ?? null,
      zone: devDataStore.zones.find((z) => z.id === v.zoneId)!,
      violationType: devDataStore.violationTypes.find((vt) => vt.id === v.violationTypeId)!,
      reporter: { id: v.reporterId, name: "Staff Member", email: "officer@parkwise.edu" },
      reviewer: v.reviewerId
        ? { id: v.reviewerId, name: "Reviewer", email: "reviewer@parkwise.edu" }
        : null,
      evidenceFiles: v.evidenceFiles ?? [],
      reviews: devDataStore.reviews.filter((r) => r.violationId === v.id),
      appeals: devDataStore.appeals.filter((a) => a.violationId === v.id),
    };
  }
}

/** Check if vehicle has already been reported in the same zone within the last 2 hours */
export async function checkDuplicateReport(
  plate: string,
  zoneId: string
): Promise<{ isDuplicate: boolean; existingViolationId?: string }> {
  const norm = normalizePlate(plate);
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

  try {
    const match = await db.violation.findFirst({
      where: {
        zoneId,
        occurredAt: { gte: twoHoursAgo },
        status: { notIn: [ViolationStatus.REJECTED, ViolationStatus.EXPIRED] },
        OR: [
          { plateInput: { contains: plate, mode: "insensitive" } },
          { vehicle: { normalizedPlate: norm } },
        ],
      },
      orderBy: { occurredAt: "desc" },
    });
    return {
      isDuplicate: !!match,
      existingViolationId: match?.id,
    };
  } catch {
    const match = devDataStore.violations.find(
      (v) =>
        v.zoneId === zoneId &&
        v.occurredAt >= twoHoursAgo &&
        v.status !== ViolationStatus.REJECTED &&
        v.status !== ViolationStatus.EXPIRED &&
        (normalizePlate(v.plateInput ?? "") === norm ||
          devDataStore.vehicles.find((veh) => veh.id === v.vehicleId)?.normalizedPlate === norm)
    );
    return {
      isDuplicate: !!match,
      existingViolationId: match?.id,
    };
  }
}

export async function createViolation(
  input: CreateViolationInput,
  reporterId: string,
  asDraft = false,
  evidenceFilename?: string
) {
  // 1. Vehicle match check
  const matchedVehicle = await findVehicleByPlate(input.plateInput);

  const status: ViolationStatus = asDraft
    ? ViolationStatus.DRAFT
    : ViolationStatus.NEEDS_REVIEW;

  const occurredAt = new Date(input.occurredAt);
  const submittedAt = asDraft ? null : new Date();

  try {
    const violation = await db.violation.create({
      data: {
        reporterId,
        zoneId: input.zoneId,
        violationTypeId: input.violationTypeId,
        vehicleId: matchedVehicle?.id ?? null,
        plateInput: input.plateInput.toUpperCase().trim(),
        occurredAt,
        submittedAt,
        status,
        notes: input.notes,
        fineAmount: null, // Warning pilot
        dueAt: null,
      },
      include: {
        vehicle: true,
        zone: true,
        violationType: true,
      },
    });

    if (evidenceFilename) {
      await db.evidenceFile.create({
        data: {
          violationId: violation.id,
          objectKey: `evidence/${violation.id}/${evidenceFilename}`,
          originalFilename: evidenceFilename,
          contentType: "image/jpeg",
          fileSize: 102400,
          capturedAt: occurredAt,
        },
      });
    }

    await createAuditLog({
      actorId: reporterId,
      action: asDraft ? "VIOLATION_DRAFTED" : "VIOLATION_SUBMITTED",
      entityType: "Violation",
      entityId: violation.id,
      newValue: { status, plate: input.plateInput, zoneId: input.zoneId },
      reason: asDraft ? "Created draft report" : "Submitted for reviewer verification",
    });

    return violation;
  } catch {
    const newId = `viol-${Date.now()}`;
    const evidenceFiles: MockEvidenceFile[] = evidenceFilename
      ? [
          {
            id: `ev-${Date.now()}`,
            violationId: newId,
            objectKey: `evidence/${newId}/${evidenceFilename}`,
            originalFilename: evidenceFilename,
            contentType: "image/jpeg",
            fileSize: 102400,
            checksum: "mock-hash",
            capturedAt: occurredAt,
            retentionUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            deletedAt: null,
          },
        ]
      : [];

    const newViolation = {
      id: newId,
      vehicleId: matchedVehicle?.id ?? null,
      reporterId,
      zoneId: input.zoneId,
      violationTypeId: input.violationTypeId,
      plateInput: input.plateInput.toUpperCase().trim(),
      occurredAt,
      submittedAt,
      status,
      notes: input.notes ?? null,
      fineAmount: null,
      dueAt: null,
      reviewerId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      evidenceFiles,
    };

    devDataStore.violations.unshift(newViolation);

    devDataStore.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: reporterId,
      action: asDraft ? "VIOLATION_DRAFTED" : "VIOLATION_SUBMITTED",
      entityType: "Violation",
      entityId: newId,
      previousValueReference: null,
      newValueReference: JSON.stringify({ status, plate: input.plateInput }),
      reason: asDraft ? "Created draft report" : "Submitted for reviewer verification",
      createdAt: new Date(),
    });

    return {
      ...newViolation,
      vehicle: matchedVehicle,
      zone: devDataStore.zones.find((z) => z.id === input.zoneId)!,
      violationType: devDataStore.violationTypes.find((vt) => vt.id === input.violationTypeId)!,
    };
  }
}

export async function reviewViolation(
  input: CreateReviewInput,
  reviewerId: string
) {
  const violation = await getViolationById(input.violationId);
  if (!violation) {
    throw new Error("Violation not found");
  }

  // Conflict of interest check: Reporter cannot review their own report
  if (violation.reporterId === reviewerId) {
    throw new Error("Reviewers cannot verify their own violation reports");
  }

  let nextStatus: ViolationStatus;
  if (input.action === ReviewAction.APPROVED) {
    // Phase 1 MVP is Warning-Only pilot
    nextStatus = ViolationStatus.WARNING_ISSUED;
  } else if (input.action === ReviewAction.REJECTED) {
    nextStatus = ViolationStatus.REJECTED;
  } else {
    // CLARIFICATION_REQUESTED returns to submitted/needs clarification
    nextStatus = ViolationStatus.SUBMITTED;
  }

  // State machine transition validation
  if (!canTransition(violation.status, nextStatus) && violation.status !== ViolationStatus.NEEDS_REVIEW) {
    throw new Error(`Cannot transition from ${violation.status} to ${nextStatus}`);
  }

  // 14 day appeal due date if warning issued
  const dueAt = nextStatus === ViolationStatus.WARNING_ISSUED
    ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    : null;

  try {
    const updated = await db.violation.update({
      where: { id: input.violationId },
      data: {
        status: nextStatus,
        reviewerId,
        fineAmount: 0, // pilot warning
        dueAt,
      },
    });

    await db.review.create({
      data: {
        violationId: input.violationId,
        reviewerId,
        action: input.action,
        reason: input.reason,
        previousStatus: violation.status,
        newStatus: nextStatus,
      },
    });

    await createAuditLog({
      actorId: reviewerId,
      action: "REVIEW_DECISION",
      entityType: "Violation",
      entityId: input.violationId,
      previousValue: { status: violation.status },
      newValue: { status: nextStatus, action: input.action },
      reason: input.reason ?? `Reviewer marked as ${input.action}`,
    });

    return updated;
  } catch {
    const target = devDataStore.violations.find((v) => v.id === input.violationId);
    if (target) {
      target.status = nextStatus;
      target.reviewerId = reviewerId;
      target.dueAt = dueAt;
      target.fineAmount = 0;
      target.updatedAt = new Date();
    }

    devDataStore.reviews.unshift({
      id: `rev-${Date.now()}`,
      violationId: input.violationId,
      reviewerId,
      action: input.action,
      reason: input.reason ?? null,
      previousStatus: violation.status,
      newStatus: nextStatus,
      createdAt: new Date(),
    });

    devDataStore.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: reviewerId,
      action: "REVIEW_DECISION",
      entityType: "Violation",
      entityId: input.violationId,
      previousValueReference: JSON.stringify({ status: violation.status }),
      newValueReference: JSON.stringify({ status: nextStatus, action: input.action }),
      reason: input.reason ?? `Reviewer marked as ${input.action}`,
      createdAt: new Date(),
    });

    return target;
  }
}

