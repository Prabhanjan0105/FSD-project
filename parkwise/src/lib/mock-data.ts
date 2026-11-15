import {
  Role,
  PermitStatus,
  Severity,
  ViolationStatus,
  ReviewAction,
  AppealStatus,
} from "@prisma/client";

export interface MockParkingZone {
  id: string;
  code: string;
  name: string;
  description: string | null;
  mapReference: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockViolationType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  severity: Severity;
  warningAmount: number | null;
  fineAmount: number | null;
  active: boolean;
}

export interface MockVehicle {
  id: string;
  normalizedPlate: string;
  displayPlate: string;
  ownerReference: string | null;
  vehicleType: string | null;
  permitStatus: PermitStatus;
  allowedZoneId: string | null;
  permitValidFrom: Date | null;
  permitValidUntil: Date | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockEvidenceFile {
  id: string;
  violationId: string;
  objectKey: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  checksum: string | null;
  capturedAt: Date | null;
  retentionUntil: Date | null;
  deletedAt: Date | null;
}

export interface MockViolation {
  id: string;
  vehicleId: string | null;
  reporterId: string;
  zoneId: string;
  violationTypeId: string;
  plateInput: string | null;
  occurredAt: Date;
  submittedAt: Date | null;
  status: ViolationStatus;
  notes: string | null;
  fineAmount: number | null;
  dueAt: Date | null;
  reviewerId: string | null;
  createdAt: Date;
  updatedAt: Date;
  evidenceFiles?: MockEvidenceFile[];
}

export interface MockReview {
  id: string;
  violationId: string;
  reviewerId: string;
  action: ReviewAction;
  reason: string | null;
  previousStatus: ViolationStatus;
  newStatus: ViolationStatus;
  createdAt: Date;
}

export interface MockAppeal {
  id: string;
  violationId: string;
  ownerId: string;
  reason: string;
  status: AppealStatus;
  decidedById: string | null;
  decisionReason: string | null;
  submittedAt: Date;
  decidedAt: Date | null;
}

export interface MockAuditLog {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousValueReference: string | null;
  newValueReference: string | null;
  reason: string | null;
  createdAt: Date;
}

// In-memory state store for development when PostgreSQL is offline
class DevDataStore {
  zones: MockParkingZone[] = [
    {
      id: "zone-a1",
      code: "A1",
      name: "Main Building Lot",
      description: "Staff and visitor parking adjacent to administration",
      mapReference: "Grid B-4",
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "zone-b1",
      code: "B1",
      name: "Student Lot North",
      description: "Commuter student permit parking on north campus",
      mapReference: "Grid D-2",
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "zone-b2",
      code: "B2",
      name: "Student Lot South",
      description: "Resident student parking near dormitories",
      mapReference: "Grid D-8",
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "zone-c1",
      code: "C1",
      name: "Library Zone",
      description: "Short-term 2-hour parking zone",
      mapReference: "Grid C-3",
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "zone-r1",
      code: "R1",
      name: "Restricted – Emergency & Service",
      description: "Emergency vehicle access only. Strict tow-away zone.",
      mapReference: "Grid A-1",
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
  ];

  violationTypes: MockViolationType[] = [
    {
      id: "vt-no-permit",
      code: "NO_PERMIT",
      name: "No Valid Permit",
      description: "Vehicle parked without a valid campus parking permit",
      severity: Severity.MEDIUM,
      warningAmount: 0,
      fineAmount: 50,
      active: true,
    },
    {
      id: "vt-wrong-zone",
      code: "WRONG_ZONE",
      name: "Wrong Zone",
      description: "Vehicle parked in an unauthorized zone for permit tier",
      severity: Severity.LOW,
      warningAmount: 0,
      fineAmount: 25,
      active: true,
    },
    {
      id: "vt-restricted",
      code: "RESTRICTED",
      name: "Restricted Area Violation",
      description: "Parked in red curb, emergency lane, or loading bay",
      severity: Severity.HIGH,
      warningAmount: 0,
      fineAmount: 100,
      active: true,
    },
    {
      id: "vt-double-park",
      code: "DOUBLE_PARK",
      name: "Double Parking / Obstruction",
      description: "Vehicle obstructing roadway or blocking other cars",
      severity: Severity.HIGH,
      warningAmount: 0,
      fineAmount: 75,
      active: true,
    },
    {
      id: "vt-expired-permit",
      code: "EXPIRED_PERMIT",
      name: "Expired Permit",
      description: "Permit expired past the 3-day grace period",
      severity: Severity.LOW,
      warningAmount: 0,
      fineAmount: 30,
      active: true,
    },
    {
      id: "vt-outside-bay",
      code: "OUTSIDE_BAY",
      name: "Outside Marked Bay",
      description: "Taking multiple spaces or straddling dividing lines",
      severity: Severity.LOW,
      warningAmount: 0,
      fineAmount: 20,
      active: true,
    },
  ];

  vehicles: MockVehicle[] = [
    {
      id: "veh-1",
      normalizedPlate: "ABC1234",
      displayPlate: "ABC 1234",
      ownerReference: "STU001",
      vehicleType: "Toyota Corolla (Blue)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-b1",
      permitValidFrom: new Date("2026-09-01"),
      permitValidUntil: new Date("2027-06-30"),
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "veh-2",
      normalizedPlate: "XYZ5678",
      displayPlate: "XYZ 5678",
      ownerReference: "STU002",
      vehicleType: "Honda Civic (Silver)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-b2",
      permitValidFrom: new Date("2026-09-01"),
      permitValidUntil: new Date("2027-06-30"),
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "veh-3",
      normalizedPlate: "STAFF01",
      displayPlate: "STAFF-01",
      ownerReference: "ENF001",
      vehicleType: "Ford F-150 (White)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-a1",
      permitValidFrom: new Date("2026-01-01"),
      permitValidUntil: new Date("2027-12-31"),
      active: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ];

  violations: MockViolation[] = [
    {
      id: "viol-101",
      vehicleId: "veh-1",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-r1",
      violationTypeId: "vt-restricted",
      plateInput: "ABC 1234",
      occurredAt: new Date("2026-11-14T09:30:00Z"),
      submittedAt: new Date("2026-11-14T09:35:00Z"),
      status: ViolationStatus.NEEDS_REVIEW,
      notes: "Parked blocking the fire lane ramp behind building C.",
      fineAmount: null,
      dueAt: null,
      reviewerId: null,
      createdAt: new Date("2026-11-14T09:35:00Z"),
      updatedAt: new Date("2026-11-14T09:35:00Z"),
      evidenceFiles: [
        {
          id: "ev-1",
          violationId: "viol-101",
          objectKey: "evidence/viol-101-sample.jpg",
          originalFilename: "firelane_car.jpg",
          contentType: "image/jpeg",
          fileSize: 245000,
          checksum: "sha256-mock-1",
          capturedAt: new Date("2026-11-14T09:30:00Z"),
          retentionUntil: new Date("2027-11-14T09:30:00Z"),
          deletedAt: null,
        },
      ],
    },
    {
      id: "viol-102",
      vehicleId: "veh-2",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-a1",
      violationTypeId: "vt-wrong-zone",
      plateInput: "XYZ 5678",
      occurredAt: new Date("2026-11-13T14:15:00Z"),
      submittedAt: new Date("2026-11-13T14:20:00Z"),
      status: ViolationStatus.WARNING_ISSUED,
      notes: "Student permit parking in faculty-only stall #14.",
      fineAmount: 0,
      dueAt: new Date("2026-11-28T14:20:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-13T14:20:00Z"),
      updatedAt: new Date("2026-11-13T15:00:00Z"),
      evidenceFiles: [
        {
          id: "ev-2",
          violationId: "viol-102",
          objectKey: "evidence/viol-102-sample.jpg",
          originalFilename: "stall14_plate.jpg",
          contentType: "image/jpeg",
          fileSize: 310000,
          checksum: "sha256-mock-2",
          capturedAt: new Date("2026-11-13T14:15:00Z"),
          retentionUntil: new Date("2027-11-13T14:15:00Z"),
          deletedAt: null,
        },
      ],
    },
  ];

  reviews: MockReview[] = [
    {
      id: "rev-1",
      violationId: "viol-102",
      reviewerId: "usr_reviewer_001",
      action: ReviewAction.APPROVED,
      reason: "Plate clearly visible, parked in Faculty Lot A1 with Student Lot B2 permit.",
      previousStatus: ViolationStatus.NEEDS_REVIEW,
      newStatus: ViolationStatus.WARNING_ISSUED,
      createdAt: new Date("2026-11-13T15:00:00Z"),
    },
  ];

  appeals: MockAppeal[] = [];

  auditLogs: MockAuditLog[] = [
    {
      id: "aud-1",
      actorId: "usr_enforcement_001",
      action: "VIOLATION_SUBMITTED",
      entityType: "Violation",
      entityId: "viol-101",
      previousValueReference: JSON.stringify({ status: "DRAFT" }),
      newValueReference: JSON.stringify({ status: "NEEDS_REVIEW" }),
      reason: "Initial report submission by officer",
      createdAt: new Date("2026-11-14T09:35:00Z"),
    },
    {
      id: "aud-2",
      actorId: "usr_reviewer_001",
      action: "REVIEW_DECISION",
      entityType: "Violation",
      entityId: "viol-102",
      previousValueReference: JSON.stringify({ status: "NEEDS_REVIEW" }),
      newValueReference: JSON.stringify({ status: "WARNING_ISSUED" }),
      reason: "Approved: First-time warning issued under pilot guidelines",
      createdAt: new Date("2026-11-13T15:00:00Z"),
    },
  ];
}

const globalForMock = globalThis as unknown as { devDataStore?: DevDataStore };
export const devDataStore = globalForMock.devDataStore ?? new DevDataStore();
if (process.env.NODE_ENV !== "production") {
  globalForMock.devDataStore = devDataStore;
}

