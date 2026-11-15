import { z } from "zod";

// ─── Enums ──────────────────────────────────────────────────────────

export const RoleEnum = z.enum([
  "ADMIN",
  "ENFORCEMENT",
  "REVIEWER",
  "OWNER",
  "FINANCE",
]);

export const ViolationStatusEnum = z.enum([
  "DRAFT",
  "SUBMITTED",
  "NEEDS_REVIEW",
  "REJECTED",
  "APPROVED",
  "WARNING_ISSUED",
  "FINE_ISSUED",
  "APPEALED",
  "APPEAL_UPHELD",
  "APPEAL_REJECTED",
  "PAID",
  "WAIVED",
  "EXPIRED",
]);

export const ReviewActionEnum = z.enum([
  "APPROVED",
  "REJECTED",
  "CLARIFICATION_REQUESTED",
]);

export const AppealStatusEnum = z.enum(["PENDING", "UPHELD", "REJECTED"]);

export const PermitStatusEnum = z.enum([
  "ACTIVE",
  "EXPIRED",
  "SUSPENDED",
  "NONE",
]);

export const SeverityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

// ─── Auth Schemas ───────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ─── User Schemas ───────────────────────────────────────────────────

export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: RoleEnum,
  collegeIdentity: z.string().optional(),
  campusScope: z.string().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

// ─── Vehicle Schemas ────────────────────────────────────────────────

export const createVehicleSchema = z.object({
  displayPlate: z
    .string()
    .min(1, "Plate number is required")
    .max(20, "Plate number too long"),
  ownerReference: z.string().optional(),
  vehicleType: z.string().optional(),
  permitStatus: PermitStatusEnum.default("NONE"),
  allowedZoneId: z.string().optional(),
  permitValidFrom: z.coerce.date().optional(),
  permitValidUntil: z.coerce.date().optional(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

export const vehicleImportRowSchema = z.object({
  plate: z.string().min(1, "Plate is required"),
  ownerReference: z.string().optional(),
  vehicleType: z.string().optional(),
  permitStatus: PermitStatusEnum.default("NONE"),
  allowedZoneCode: z.string().optional(),
  permitValidFrom: z.coerce.date().optional(),
  permitValidUntil: z.coerce.date().optional(),
});

export type VehicleImportRow = z.infer<typeof vehicleImportRowSchema>;

// ─── Parking Zone Schemas ───────────────────────────────────────────

export const createParkingZoneSchema = z.object({
  code: z
    .string()
    .min(1, "Zone code is required")
    .max(10, "Zone code too long")
    .transform((v) => v.toUpperCase()),
  name: z.string().min(2, "Zone name must be at least 2 characters"),
  description: z.string().optional(),
  mapReference: z.string().optional(),
});

export type CreateParkingZoneInput = z.infer<typeof createParkingZoneSchema>;

// ─── Violation Type Schemas ─────────────────────────────────────────

export const createViolationTypeSchema = z.object({
  code: z
    .string()
    .min(1, "Code is required")
    .max(20)
    .transform((v) => v.toUpperCase()),
  name: z.string().min(2, "Name is required"),
  description: z.string().optional(),
  severity: SeverityEnum.default("MEDIUM"),
  warningAmount: z.coerce.number().min(0).optional(),
  fineAmount: z.coerce.number().min(0).optional(),
});

export type CreateViolationTypeInput = z.infer<
  typeof createViolationTypeSchema
>;

// ─── Violation Schemas ──────────────────────────────────────────────

export const createViolationSchema = z.object({
  plateInput: z.string().min(1, "Plate number is required"),
  zoneId: z.string().min(1, "Zone is required"),
  violationTypeId: z.string().min(1, "Violation type is required"),
  occurredAt: z.coerce.date(),
  notes: z.string().max(500, "Notes too long").optional(),
});

export type CreateViolationInput = z.infer<typeof createViolationSchema>;

export const submitViolationSchema = z.object({
  violationId: z.string().min(1),
});

// ─── Review Schemas ─────────────────────────────────────────────────

export const createReviewSchema = z.object({
  violationId: z.string().min(1),
  action: ReviewActionEnum,
  reason: z.string().optional(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

// ─── Appeal Schemas ─────────────────────────────────────────────────

export const createAppealSchema = z.object({
  violationId: z.string().min(1),
  reason: z
    .string()
    .min(10, "Please provide a detailed reason (at least 10 characters)")
    .max(2000),
});

export type CreateAppealInput = z.infer<typeof createAppealSchema>;

export const decideAppealSchema = z.object({
  appealId: z.string().min(1),
  status: z.enum(["UPHELD", "REJECTED"]),
  decisionReason: z.string().min(1, "A reason is required for the decision"),
});

export type DecideAppealInput = z.infer<typeof decideAppealSchema>;

// ─── Utility ────────────────────────────────────────────────────────

/** Normalize a license plate: uppercase, strip spaces/dashes/dots */
export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[\s\-\.]/g, "");
}

