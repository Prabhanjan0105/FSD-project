import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getViolationById } from "@/lib/services/violations.service";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const violation = await getViolationById(id);

  if (!violation) {
    return NextResponse.json({ error: "Violation not found" }, { status: 404 });
  }

  // Owners can only view violations on their own vehicle
  if (
    session.user.role === "OWNER" &&
    violation.vehicle?.ownerReference !== session.user.id &&
    violation.vehicle?.ownerReference !== "STU001" // demo mapping
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  return NextResponse.json({ data: violation });
}

