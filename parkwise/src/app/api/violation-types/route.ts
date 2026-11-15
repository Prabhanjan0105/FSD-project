import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getViolationTypes, createViolationType } from "@/lib/services/violation-types.service";
import { createViolationTypeSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const types = await getViolationTypes();
  return NextResponse.json({ data: types });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createViolationTypeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const vt = await createViolationType(parsed.data);
    return NextResponse.json({ data: vt }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create violation type";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

