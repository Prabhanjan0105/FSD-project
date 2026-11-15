import { ViolationStatus } from "@prisma/client";

/**
 * Defines the allowed status transitions for violations.
 * Each key is the current status, and the value is an array of allowed next statuses.
 */
export const VIOLATION_TRANSITIONS: Record<
  ViolationStatus,
  ViolationStatus[]
> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["NEEDS_REVIEW"],
  NEEDS_REVIEW: ["APPROVED", "REJECTED", "SUBMITTED"], // SUBMITTED = clarification returned
  REJECTED: [], // terminal
  APPROVED: ["WARNING_ISSUED", "FINE_ISSUED"],
  WARNING_ISSUED: ["APPEALED", "EXPIRED"],
  FINE_ISSUED: ["APPEALED", "PAID", "EXPIRED"],
  APPEALED: ["APPEAL_UPHELD", "APPEAL_REJECTED"],
  APPEAL_UPHELD: ["WAIVED"],
  APPEAL_REJECTED: ["FINE_ISSUED", "WARNING_ISSUED", "PAID"],
  PAID: [], // terminal
  WAIVED: [], // terminal
  EXPIRED: [], // terminal
};

/**
 * Check if a status transition is valid.
 */
export function canTransition(
  from: ViolationStatus,
  to: ViolationStatus
): boolean {
  return VIOLATION_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Get the human-readable label for a violation status.
 */
export function getStatusLabel(status: ViolationStatus): string {
  const labels: Record<ViolationStatus, string> = {
    DRAFT: "Draft",
    SUBMITTED: "Submitted",
    NEEDS_REVIEW: "Needs Review",
    REJECTED: "Rejected",
    APPROVED: "Approved",
    WARNING_ISSUED: "Warning Issued",
    FINE_ISSUED: "Fine Issued",
    APPEALED: "Appealed",
    APPEAL_UPHELD: "Appeal Upheld",
    APPEAL_REJECTED: "Appeal Rejected",
    PAID: "Paid",
    WAIVED: "Waived",
    EXPIRED: "Expired",
  };
  return labels[status];
}

/**
 * Get the status badge color for UI rendering.
 */
export function getStatusColor(status: ViolationStatus): string {
  const colors: Record<ViolationStatus, string> = {
    DRAFT: "bg-gray-100 text-gray-700",
    SUBMITTED: "bg-blue-100 text-blue-700",
    NEEDS_REVIEW: "bg-yellow-100 text-yellow-700",
    REJECTED: "bg-red-100 text-red-700",
    APPROVED: "bg-green-100 text-green-700",
    WARNING_ISSUED: "bg-orange-100 text-orange-700",
    FINE_ISSUED: "bg-red-100 text-red-700",
    APPEALED: "bg-purple-100 text-purple-700",
    APPEAL_UPHELD: "bg-green-100 text-green-700",
    APPEAL_REJECTED: "bg-red-100 text-red-700",
    PAID: "bg-emerald-100 text-emerald-700",
    WAIVED: "bg-gray-100 text-gray-500",
    EXPIRED: "bg-gray-100 text-gray-400",
  };
  return colors[status];
}

