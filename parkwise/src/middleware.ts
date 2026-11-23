import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getRoleDefaultPath } from "@/lib/auth/permissions";
import type { Role } from "@prisma/client";

// Routes that require specific roles
const ROLE_ROUTES: Record<string, Role[]> = {
  "/admin": ["ADMIN"],
  "/enforcement": ["ADMIN", "ENFORCEMENT"],
  "/review": ["ADMIN", "REVIEWER"],
  "/dashboard": ["OWNER"],
  "/finance": ["ADMIN", "FINANCE"],
};

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  "/login",
  "/api/auth",
  "/find-parking",
  "/parking",
  "/api/parking-slots",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Allow static files and API routes that handle their own auth
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const session = req.auth;

  // Not authenticated → redirect to login
  if (!session?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Root path → redirect to role-specific dashboard
  if (pathname === "/") {
    const role = session.user.role as Role;
    const defaultPath = getRoleDefaultPath(role);
    return NextResponse.redirect(new URL(defaultPath, req.url));
  }

  // Check role-based route access
  for (const [route, allowedRoles] of Object.entries(ROLE_ROUTES)) {
    if (pathname.startsWith(route)) {
      if (!allowedRoles.includes(session.user.role as Role)) {
        const defaultPath = getRoleDefaultPath(session.user.role as Role);
        return NextResponse.redirect(new URL(defaultPath, req.url));
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

