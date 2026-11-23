import {
  PermitStatus,
  Severity,
  ViolationStatus,
  ReviewAction,
  AppealStatus,
  PaymentStatus,
  SlotStatus,
  SlotType,
} from "@prisma/client";

export interface MockParkingZone {
  id: string;
  code: string;
  name: string;
  description: string | null;
  mapReference: string | null;
  totalSlots: number;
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

export interface MockPayment {
  id: string;
  violationId: string;
  plateNumber: string;
  amount: number;
  status: PaymentStatus;
  externalReference: string | null;
  paidAt: Date | null;
  createdAt: Date;
}

export interface MockVehicleEntryExit {
  id: string;
  vehicleId: string | null;
  plateNumber: string;
  zoneId: string;
  action: "ENTRY" | "EXIT";
  timestamp: Date;
  createdAt: Date;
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

export interface MockParkingSlot {
  id: string;
  slotNumber: string;
  row: string;
  position: number;
  zoneId: string;
  status: SlotStatus;
  slotType: SlotType;
  vehicleId: string | null;
  entryTime: Date | null;
  reservedBy: string | null;
  reservedUntil: Date | null;
  active: boolean;
  updatedAt: Date;
}

// ── Slot generation helpers ─────────────────────────────────────────

interface OccupiedSpec {
  slotNumber: string;
  vehicleId: string;
  entryTime: Date;
}

function generateZoneSlots(
  zoneId: string,
  zoneCode: string,
  rowCount: number,
  perRow: number,
  occupied: OccupiedSpec[],
  reserved: string[],
  outOfService: string[],
  baselineOccupiedCount: number,
): MockParkingSlot[] {
  const slots: MockParkingSlot[] = [];
  const occMap = new Map(occupied.map((o) => [o.slotNumber, o]));
  const resSet = new Set(reserved);
  const oosSet = new Set(outOfService);
  const rowLabels = "ABCDEFGHIJKLMNOP".slice(0, rowCount).split("");

  const allNumbers: string[] = [];
  for (const r of rowLabels) {
    for (let p = 1; p <= perRow; p++) {
      allNumbers.push(`${r}${String(p).padStart(2, "0")}`);
    }
  }

  // Pick baseline occupied slots (avoid already-assigned, reserved, oos)
  const availableForBaseline = allNumbers.filter(
    (s) => !occMap.has(s) && !resSet.has(s) && !oosSet.has(s),
  );
  const shuffled = availableForBaseline
    .slice()
    .sort(() => Math.sin(hashCode(zoneId + s(availableForBaseline.length))) - 0.5);
  const baselineSet = new Set(shuffled.slice(0, baselineOccupiedCount));

  for (const r of rowLabels) {
    for (let p = 1; p <= perRow; p++) {
      const num = `${r}${String(p).padStart(2, "0")}`;
      const occ = occMap.get(num);
      let status: SlotStatus = SlotStatus.AVAILABLE;
      let vehicleId: string | null = null;
      let entryTime: Date | null = null;
      let reservedBy: string | null = null;
      let reservedUntil: Date | null = null;

      if (occ) {
        status = SlotStatus.OCCUPIED;
        vehicleId = occ.vehicleId;
        entryTime = occ.entryTime;
      } else if (resSet.has(num)) {
        status = SlotStatus.RESERVED;
        reservedBy = "ADMIN";
        reservedUntil = new Date("2027-06-30");
      } else if (oosSet.has(num)) {
        status = SlotStatus.OUT_OF_SERVICE;
      } else if (baselineSet.has(num)) {
        status = SlotStatus.OCCUPIED;
        entryTime = new Date(
          Date.now() - (2 + Math.floor(hashCode(num) % 6)) * 3600000,
        );
      }

      let slotType: SlotType = SlotType.STANDARD;
      if ((r === "A" || r === "B") && p === 1) {
        slotType = SlotType.ACCESSIBLE;
      } else if (r === "A" && p === 2) {
        slotType = SlotType.EV;
      }

      slots.push({
        id: `slot-${zoneCode.toLowerCase()}-${num.toLowerCase()}`,
        slotNumber: num,
        row: r,
        position: p,
        zoneId,
        status,
        slotType,
        vehicleId,
        entryTime,
        reservedBy,
        reservedUntil,
        active: true,
        updatedAt: new Date(),
      });
    }
  }
  return slots;
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function s(n: number): string {
  return String(n);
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
      totalSlots: 50,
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
      totalSlots: 120,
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
      totalSlots: 80,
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
      totalSlots: 40,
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
      totalSlots: 15,
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
  ];

  violationTypes: MockViolationType[] = [
    {
      id: "vt-no-permit",
      code: "NO_PERMIT",
      name: "🚫 No Valid Permit",
      description: "Vehicle parked without a valid campus parking permit",
      severity: Severity.MEDIUM,
      warningAmount: 0,
      fineAmount: 500,
      active: true,
    },
    {
      id: "vt-wrong-zone",
      code: "WRONG_ZONE",
      name: "📍 Wrong Zone",
      description: "Vehicle parked in an unauthorized zone for permit tier",
      severity: Severity.MEDIUM,
      warningAmount: 0,
      fineAmount: 750,
      active: true,
    },
    {
      id: "vt-restricted",
      code: "RESTRICTED",
      name: "🚨 Restricted Area Violation",
      description: "Parked in red curb, emergency lane, or loading bay",
      severity: Severity.HIGH,
      warningAmount: 0,
      fineAmount: 2000,
      active: true,
    },
    {
      id: "vt-double-park",
      code: "DOUBLE_PARK",
      name: "🅿️ Double Parking / Obstruction",
      description: "Vehicle obstructing roadway or blocking other cars",
      severity: Severity.MEDIUM,
      warningAmount: 0,
      fineAmount: 400,
      active: true,
    },
    {
      id: "vt-outside-bay",
      code: "OUTSIDE_BAY",
      name: "↔️ Outside Marked Bay",
      description: "Taking multiple spaces or straddling dividing lines",
      severity: Severity.LOW,
      warningAmount: 0,
      fineAmount: 300,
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
    {
      id: "veh-4",
      normalizedPlate: "KA01AB1234",
      displayPlate: "KA 01 AB 1234",
      ownerReference: "FAC001",
      vehicleType: "Hyundai Creta (Grey)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-a1",
      permitValidFrom: new Date("2026-08-01"),
      permitValidUntil: new Date("2027-07-31"),
      active: true,
      createdAt: new Date("2026-08-01"),
      updatedAt: new Date("2026-08-01"),
    },
    {
      id: "veh-5",
      normalizedPlate: "MH02CD5678",
      displayPlate: "MH 02 CD 5678",
      ownerReference: "STU003",
      vehicleType: "Volkswagen Polo (Red)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-b1",
      permitValidFrom: new Date("2026-09-15"),
      permitValidUntil: new Date("2027-06-30"),
      active: true,
      createdAt: new Date("2026-09-15"),
      updatedAt: new Date("2026-09-15"),
    },
    {
      id: "veh-6",
      normalizedPlate: "DL03EF9012",
      displayPlate: "DL 03 EF 9012",
      ownerReference: "STU004",
      vehicleType: "Kia Seltos (Black)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-b2",
      permitValidFrom: new Date("2026-09-01"),
      permitValidUntil: new Date("2027-06-30"),
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-09-01"),
    },
    {
      id: "veh-7",
      normalizedPlate: "TN07GH3456",
      displayPlate: "TN 07 GH 3456",
      ownerReference: "VIS001",
      vehicleType: "Tata Nexon (White)",
      permitStatus: PermitStatus.EXPIRED,
      allowedZoneId: "zone-c1",
      permitValidFrom: new Date("2026-09-01"),
      permitValidUntil: new Date("2026-10-31"),
      active: true,
      createdAt: new Date("2026-09-01"),
      updatedAt: new Date("2026-11-01"),
    },
    {
      id: "veh-8",
      normalizedPlate: "KA05JK7890",
      displayPlate: "KA 05 JK 7890",
      ownerReference: "STU005",
      vehicleType: "Maruti Swift (Blue)",
      permitStatus: PermitStatus.ACTIVE,
      allowedZoneId: "zone-b1",
      permitValidFrom: new Date("2026-10-01"),
      permitValidUntil: new Date("2027-06-30"),
      active: true,
      createdAt: new Date("2026-10-01"),
      updatedAt: new Date("2026-10-01"),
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
      occurredAt: new Date("2026-11-18T09:30:00Z"),
      submittedAt: new Date("2026-11-18T09:35:00Z"),
      status: ViolationStatus.NEEDS_REVIEW,
      notes: "Parked blocking the fire lane ramp behind building C.",
      fineAmount: 2000,
      dueAt: new Date("2026-12-02T09:35:00Z"),
      reviewerId: null,
      createdAt: new Date("2026-11-18T09:35:00Z"),
      updatedAt: new Date("2026-11-18T09:35:00Z"),
      evidenceFiles: [
        {
          id: "ev-1",
          violationId: "viol-101",
          objectKey: "evidence/viol-101-sample.jpg",
          originalFilename: "firelane_car.jpg",
          contentType: "image/jpeg",
          fileSize: 245000,
          checksum: "sha256-mock-1",
          capturedAt: new Date("2026-11-18T09:30:00Z"),
          retentionUntil: new Date("2027-11-18T09:30:00Z"),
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
      occurredAt: new Date("2026-11-17T14:15:00Z"),
      submittedAt: new Date("2026-11-17T14:20:00Z"),
      status: ViolationStatus.WARNING_ISSUED,
      notes: "Student permit parking in faculty-only stall #14.",
      fineAmount: 0,
      dueAt: new Date("2026-12-01T14:20:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-17T14:20:00Z"),
      updatedAt: new Date("2026-11-17T15:00:00Z"),
      evidenceFiles: [
        {
          id: "ev-2",
          violationId: "viol-102",
          objectKey: "evidence/viol-102-sample.jpg",
          originalFilename: "stall14_plate.jpg",
          contentType: "image/jpeg",
          fileSize: 310000,
          checksum: "sha256-mock-2",
          capturedAt: new Date("2026-11-17T14:15:00Z"),
          retentionUntil: new Date("2027-11-17T14:15:00Z"),
          deletedAt: null,
        },
      ],
    },
    {
      id: "viol-103",
      vehicleId: "veh-5",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-b1",
      violationTypeId: "vt-double-park",
      plateInput: "MH 02 CD 5678",
      occurredAt: new Date("2026-11-16T11:20:00Z"),
      submittedAt: new Date("2026-11-16T11:25:00Z"),
      status: ViolationStatus.FINE_ISSUED,
      notes: "Double parked in aisle 3 blocking commuter exit lane.",
      fineAmount: 400,
      dueAt: new Date("2026-11-30T11:25:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-16T11:25:00Z"),
      updatedAt: new Date("2026-11-16T12:00:00Z"),
    },
    {
      id: "viol-104",
      vehicleId: "veh-7",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-c1",
      violationTypeId: "vt-no-permit",
      plateInput: "TN 07 GH 3456",
      occurredAt: new Date("2026-11-15T15:45:00Z"),
      submittedAt: new Date("2026-11-15T15:50:00Z"),
      status: ViolationStatus.PAID,
      notes: "Parked in library zone without valid permit pass.",
      fineAmount: 500,
      dueAt: new Date("2026-11-29T15:50:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-15T15:50:00Z"),
      updatedAt: new Date("2026-11-16T10:00:00Z"),
    },
    {
      id: "viol-105",
      vehicleId: "veh-8",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-b1",
      violationTypeId: "vt-outside-bay",
      plateInput: "KA 05 JK 7890",
      occurredAt: new Date("2026-11-14T08:50:00Z"),
      submittedAt: new Date("2026-11-14T08:55:00Z"),
      status: ViolationStatus.PAID,
      notes: "Straddling two bays in student lot B1.",
      fineAmount: 300,
      dueAt: new Date("2026-11-28T08:55:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-14T08:55:00Z"),
      updatedAt: new Date("2026-11-15T16:20:00Z"),
    },
    {
      id: "viol-106",
      vehicleId: null,
      reporterId: "usr_enforcement_001",
      zoneId: "zone-a1",
      violationTypeId: "vt-wrong-zone",
      plateInput: "KA 51 Z 9999",
      occurredAt: new Date("2026-11-12T13:10:00Z"),
      submittedAt: new Date("2026-11-12T13:15:00Z"),
      status: ViolationStatus.APPEAL_UPHELD,
      notes: "Visitor parked in admin stall with temporary pass on dashboard.",
      fineAmount: 750,
      dueAt: new Date("2026-11-26T13:15:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-12T13:15:00Z"),
      updatedAt: new Date("2026-11-13T10:00:00Z"),
    },
    {
      id: "viol-107",
      vehicleId: "veh-6",
      reporterId: "usr_enforcement_001",
      zoneId: "zone-b2",
      violationTypeId: "vt-outside-bay",
      plateInput: "DL 03 EF 9012",
      occurredAt: new Date("2026-11-10T16:30:00Z"),
      submittedAt: new Date("2026-11-10T16:35:00Z"),
      status: ViolationStatus.FINE_ISSUED,
      notes: "Overhanging pathway near student residence hall.",
      fineAmount: 300,
      dueAt: new Date("2026-11-24T16:35:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-10T16:35:00Z"),
      updatedAt: new Date("2026-11-11T09:15:00Z"),
    },
    {
      id: "viol-108",
      vehicleId: null,
      reporterId: "usr_enforcement_001",
      zoneId: "zone-r1",
      violationTypeId: "vt-restricted",
      plateInput: "UP 16 AB 4444",
      occurredAt: new Date("2026-11-05T10:00:00Z"),
      submittedAt: new Date("2026-11-05T10:05:00Z"),
      status: ViolationStatus.PAID,
      notes: "Delivery van parked blocking ambulance dock.",
      fineAmount: 2000,
      dueAt: new Date("2026-11-19T10:05:00Z"),
      reviewerId: "usr_reviewer_001",
      createdAt: new Date("2026-11-05T10:05:00Z"),
      updatedAt: new Date("2026-11-06T14:30:00Z"),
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
      createdAt: new Date("2026-11-17T15:00:00Z"),
    },
    {
      id: "rev-2",
      violationId: "viol-103",
      reviewerId: "usr_reviewer_001",
      action: ReviewAction.APPROVED,
      reason: "Obstruction verified from photographic evidence.",
      previousStatus: ViolationStatus.NEEDS_REVIEW,
      newStatus: ViolationStatus.FINE_ISSUED,
      createdAt: new Date("2026-11-16T12:00:00Z"),
    },
  ];

  appeals: MockAppeal[] = [
    {
      id: "app-1",
      violationId: "viol-106",
      ownerId: "usr_student_001",
      reason: "Official guest permit was displayed behind rearview mirror.",
      status: AppealStatus.UPHELD,
      decidedById: "usr_reviewer_001",
      decisionReason: "Pass confirmed valid for event hours. Fine waived.",
      submittedAt: new Date("2026-11-12T16:00:00Z"),
      decidedAt: new Date("2026-11-13T10:00:00Z"),
    },
  ];

  payments: MockPayment[] = [
    {
      id: "pay-1",
      violationId: "viol-104",
      plateNumber: "TN 07 GH 3456",
      amount: 500,
      status: PaymentStatus.CONFIRMED,
      externalReference: "UPI-PARK-902148",
      paidAt: new Date("2026-11-16T10:00:00Z"),
      createdAt: new Date("2026-11-16T10:00:00Z"),
    },
    {
      id: "pay-2",
      violationId: "viol-105",
      plateNumber: "KA 05 JK 7890",
      amount: 300,
      status: PaymentStatus.CONFIRMED,
      externalReference: "CARD-AUTH-884102",
      paidAt: new Date("2026-11-15T16:20:00Z"),
      createdAt: new Date("2026-11-15T16:20:00Z"),
    },
    {
      id: "pay-3",
      violationId: "viol-108",
      plateNumber: "UP 16 AB 4444",
      amount: 2000,
      status: PaymentStatus.CONFIRMED,
      externalReference: "NETBANK-REF-77192",
      paidAt: new Date("2026-11-06T14:30:00Z"),
      createdAt: new Date("2026-11-06T14:30:00Z"),
    },
  ];

  entryExits: MockVehicleEntryExit[] = [
    // Today (2026-11-18) movements
    {
      id: "ee-1",
      vehicleId: "veh-4",
      plateNumber: "KA 01 AB 1234",
      zoneId: "zone-a1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T08:15:00Z"),
      createdAt: new Date("2026-11-18T08:15:00Z"),
    },
    {
      id: "ee-2",
      vehicleId: "veh-1",
      plateNumber: "ABC 1234",
      zoneId: "zone-b1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T08:45:00Z"),
      createdAt: new Date("2026-11-18T08:45:00Z"),
    },
    {
      id: "ee-3",
      vehicleId: "veh-5",
      plateNumber: "MH 02 CD 5678",
      zoneId: "zone-b1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T09:10:00Z"),
      createdAt: new Date("2026-11-18T09:10:00Z"),
    },
    {
      id: "ee-4",
      vehicleId: "veh-3",
      plateNumber: "STAFF-01",
      zoneId: "zone-a1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T09:25:00Z"),
      createdAt: new Date("2026-11-18T09:25:00Z"),
    },
    {
      id: "ee-5",
      vehicleId: "veh-2",
      plateNumber: "XYZ 5678",
      zoneId: "zone-b2",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T09:40:00Z"),
      createdAt: new Date("2026-11-18T09:40:00Z"),
    },
    {
      id: "ee-6",
      vehicleId: "veh-8",
      plateNumber: "KA 05 JK 7890",
      zoneId: "zone-c1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T10:15:00Z"),
      createdAt: new Date("2026-11-18T10:15:00Z"),
    },
    {
      id: "ee-7",
      vehicleId: "veh-6",
      plateNumber: "DL 03 EF 9012",
      zoneId: "zone-b2",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T10:30:00Z"),
      createdAt: new Date("2026-11-18T10:30:00Z"),
    },
    {
      id: "ee-8",
      vehicleId: "veh-8",
      plateNumber: "KA 05 JK 7890",
      zoneId: "zone-c1",
      action: "EXIT",
      timestamp: new Date("2026-11-18T12:05:00Z"),
      createdAt: new Date("2026-11-18T12:05:00Z"),
    },
    {
      id: "ee-9",
      vehicleId: "veh-1",
      plateNumber: "ABC 1234",
      zoneId: "zone-b1",
      action: "EXIT",
      timestamp: new Date("2026-11-18T13:20:00Z"),
      createdAt: new Date("2026-11-18T13:20:00Z"),
    },
    {
      id: "ee-10",
      vehicleId: "veh-7",
      plateNumber: "TN 07 GH 3456",
      zoneId: "zone-c1",
      action: "ENTRY",
      timestamp: new Date("2026-11-18T13:45:00Z"),
      createdAt: new Date("2026-11-18T13:45:00Z"),
    },

    // Yesterday (2026-11-17)
    {
      id: "ee-11",
      vehicleId: "veh-4",
      plateNumber: "KA 01 AB 1234",
      zoneId: "zone-a1",
      action: "ENTRY",
      timestamp: new Date("2026-11-17T08:20:00Z"),
      createdAt: new Date("2026-11-17T08:20:00Z"),
    },
    {
      id: "ee-12",
      vehicleId: "veh-1",
      plateNumber: "ABC 1234",
      zoneId: "zone-b1",
      action: "ENTRY",
      timestamp: new Date("2026-11-17T08:55:00Z"),
      createdAt: new Date("2026-11-17T08:55:00Z"),
    },
    {
      id: "ee-13",
      vehicleId: "veh-2",
      plateNumber: "XYZ 5678",
      zoneId: "zone-a1",
      action: "ENTRY",
      timestamp: new Date("2026-11-17T09:15:00Z"),
      createdAt: new Date("2026-11-17T09:15:00Z"),
    },
    {
      id: "ee-14",
      vehicleId: "veh-4",
      plateNumber: "KA 01 AB 1234",
      zoneId: "zone-a1",
      action: "EXIT",
      timestamp: new Date("2026-11-17T17:10:00Z"),
      createdAt: new Date("2026-11-17T17:10:00Z"),
    },

    // 2026-11-16
    {
      id: "ee-15",
      vehicleId: "veh-5",
      plateNumber: "MH 02 CD 5678",
      zoneId: "zone-b1",
      action: "ENTRY",
      timestamp: new Date("2026-11-16T09:00:00Z"),
      createdAt: new Date("2026-11-16T09:00:00Z"),
    },
    {
      id: "ee-16",
      vehicleId: "veh-5",
      plateNumber: "MH 02 CD 5678",
      zoneId: "zone-b1",
      action: "EXIT",
      timestamp: new Date("2026-11-16T14:30:00Z"),
      createdAt: new Date("2026-11-16T14:30:00Z"),
    },
  ];

  auditLogs: MockAuditLog[] = [
    {
      id: "aud-1",
      actorId: "usr_enforcement_001",
      action: "VIOLATION_SUBMITTED",
      entityType: "Violation",
      entityId: "viol-101",
      previousValueReference: JSON.stringify({ status: "DRAFT" }),
      newValueReference: JSON.stringify({ status: "NEEDS_REVIEW" }),
      reason: "Initial report submission by officer for restricted fire lane parking",
      createdAt: new Date("2026-11-18T09:35:00Z"),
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
      createdAt: new Date("2026-11-17T15:00:00Z"),
    },
    {
      id: "aud-3",
      actorId: "usr_reviewer_001",
      action: "FINE_RECORDED",
      entityType: "Payment",
      entityId: "pay-1",
      previousValueReference: JSON.stringify({ status: "PENDING" }),
      newValueReference: JSON.stringify({ status: "CONFIRMED", amount: 500 }),
      reason: "Settlement received via online portal",
      createdAt: new Date("2026-11-16T10:00:00Z"),
    },
    {
      id: "aud-4",
      actorId: "usr_admin_001",
      action: "ZONE_CAPACITY_UPDATED",
      entityType: "ParkingZone",
      entityId: "zone-b1",
      previousValueReference: JSON.stringify({ totalSlots: 100 }),
      newValueReference: JSON.stringify({ totalSlots: 120 }),
      reason: "Re-striped bays on north perimeter added 20 spaces",
      createdAt: new Date("2026-11-14T11:00:00Z"),
    },
  ];

  // ── Parking Slots (auto-generated per zone) ──────────────────────
  slots: MockParkingSlot[] = [
    // Zone A1 — Main Building Lot (50 slots, 5 rows × 10)
    // Currently parked (from entry/exit): veh-4 @ 08:15, veh-3 @ 09:25
    ...generateZoneSlots(
      "zone-a1", "A1", 5, 10,
      [
        { slotNumber: "A03", vehicleId: "veh-4", entryTime: new Date("2026-11-18T08:15:00Z") },
        { slotNumber: "B07", vehicleId: "veh-3", entryTime: new Date("2026-11-18T09:25:00Z") },
      ],
      ["A01", "A02"],       // Reserved — Dean & Vice-Chancellor
      ["E10"],              // Out of service — pothole repair
      18,                   // Additional baseline occupied
    ),
    // Zone B1 — Student Lot North (120 slots, 12 rows × 10)
    // Currently parked: veh-5 @ 09:10
    ...generateZoneSlots(
      "zone-b1", "B1", 12, 10,
      [
        { slotNumber: "C04", vehicleId: "veh-5", entryTime: new Date("2026-11-18T09:10:00Z") },
      ],
      ["A01"],              // Reserved — RA parking
      ["G10", "L10"],       // Out of service — repaving
      68,                   // Baseline occupied (~57%)
    ),
    // Zone B2 — Student Lot South (80 slots, 8 rows × 10)
    // Currently parked: veh-2 @ 09:40, veh-6 @ 10:30
    ...generateZoneSlots(
      "zone-b2", "B2", 8, 10,
      [
        { slotNumber: "B02", vehicleId: "veh-2", entryTime: new Date("2026-11-18T09:40:00Z") },
        { slotNumber: "D05", vehicleId: "veh-6", entryTime: new Date("2026-11-18T10:30:00Z") },
      ],
      ["A01"],              // Reserved — Hostel warden
      ["H10"],              // Out of service
      40,                   // Baseline occupied (~52%)
    ),
    // Zone C1 — Library Zone (40 slots, 4 rows × 10)
    // Currently parked: veh-7 @ 13:45
    ...generateZoneSlots(
      "zone-c1", "C1", 4, 10,
      [
        { slotNumber: "B08", vehicleId: "veh-7", entryTime: new Date("2026-11-18T13:45:00Z") },
      ],
      [],                   // No reserved
      ["D10"],              // Out of service
      18,                   // Baseline (~47%)
    ),
    // Zone R1 — Restricted / Emergency (15 slots: row A=10, row B=5)
    ...generateZoneSlots(
      "zone-r1", "R1", 2, 10,
      [],
      ["A01", "A02"],       // Reserved — Ambulance bays
      ["B05"],              // Out of service
      3,                    // Emergency vehicles
    ).filter((sl) => !(sl.row === "B" && sl.position > 5)), // R1 only has 15 slots
  ];
}

const globalForMock = globalThis as unknown as { devDataStore?: DevDataStore };
export const devDataStore = globalForMock.devDataStore ?? new DevDataStore();
if (process.env.NODE_ENV !== "production") {
  globalForMock.devDataStore = devDataStore;
}
