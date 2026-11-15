import { Role } from "@prisma/client";

/**
 * Permission definitions for each role.
 * Each role has a set of allowed actions.
 */
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  ADMIN: [
    "users:create",
    "users:read",
    "users:update",
    "users:deactivate",
    "roles:assign",
    "vehicles:import",
    "vehicles:read",
    "vehicles:update",
    "zones:create",
    "zones:read",
    "zones:update",
    "zones:deactivate",
    "violation-types:create",
    "violation-types:read",
    "violation-types:update",
    "violations:read",
    "reviews:read",
    "appeals:read",
    "audit:read",
    "reports:read",
    "reports:export",
    "retention:configure",
  ],
  ENFORCEMENT: [
    "zones:read",
    "vehicles:search",
    "violations:create",
    "violations:read:own",
    "violations:submit",
    "evidence:upload",
  ],
  REVIEWER: [
    "violations:read",
    "violations:review",
    "reviews:create",
    "reviews:read",
    "evidence:read",
    "vehicles:read",
    "appeals:read",
    "appeals:decide",
    "audit:read",
  ],
  OWNER: [
    "vehicles:read:own",
    "violations:read:own",
    "evidence:read:own",
    "appeals:create",
    "appeals:read:own",
    "appeals:upload",
    "notifications:read:own",
    "payments:read:own",
  ],
  FINANCE: [
    "violations:read",
    "payments:read",
    "payments:record",
    "reports:read",
    "reports:export",
  ],
};

/**
 * Check if a role has a specific permission.
 */
export function hasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Check if a role has ANY of the listed permissions.
 */
export function hasAnyPermission(
  role: Role,
  permissions: string[]
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

/**
 * Get the display name for a role.
 */
export function getRoleLabel(role: Role): string {
  const labels: Record<Role, string> = {
    ADMIN: "Administrator",
    ENFORCEMENT: "Enforcement Staff",
    REVIEWER: "Reviewer",
    OWNER: "Vehicle Owner",
    FINANCE: "Finance Officer",
  };
  return labels[role];
}

/**
 * Get the default redirect path for a role after login.
 */
export function getRoleDefaultPath(role: Role): string {
  const paths: Record<Role, string> = {
    ADMIN: "/admin",
    ENFORCEMENT: "/enforcement",
    REVIEWER: "/review",
    OWNER: "/dashboard",
    FINANCE: "/finance",
  };
  return paths[role];
}

