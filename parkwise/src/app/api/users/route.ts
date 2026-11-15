import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_USERS } from "@/lib/auth/demo-users";
import { createUserSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const users = await db.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        collegeIdentity: true,
        campusScope: true,
        active: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ data: users });
  } catch {
    // Development fallback
    return NextResponse.json({
      data: DEMO_USERS.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        collegeIdentity: u.collegeIdentity,
        campusScope: "Main Campus",
        active: true,
        createdAt: new Date("2026-09-01"),
      })),
    });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    try {
      const newUser = await db.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash: parsed.data.password,
          role: parsed.data.role,
          collegeIdentity: parsed.data.collegeIdentity,
          campusScope: parsed.data.campusScope,
        },
      });
      return NextResponse.json({ data: newUser }, { status: 201 });
    } catch {
      // Dev fallback
      const created = {
        id: `usr-${Date.now()}`,
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
        collegeIdentity: parsed.data.collegeIdentity || "EXT001",
      };
      DEMO_USERS.push(created);
      return NextResponse.json({ data: created }, { status: 201 });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create user";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

