import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getViolations,
  createViolation,
  checkDuplicateReport,
} from "@/lib/services/violations.service";
import { createViolationSchema } from "@/lib/validations";
import { ViolationStatus } from "@prisma/client";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as ViolationStatus | null;
  const zoneId = searchParams.get("zoneId") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const myReportsOnly = searchParams.get("myReports") === "true";

  // Enforcement staff can see their own reports or all if permitted
  const reporterId =
    session.user.role === "ENFORCEMENT" || myReportsOnly
      ? session.user.id
      : undefined;

  const violations = await getViolations({
    status: status ?? undefined,
    zoneId,
    reporterId,
    search,
  });

  return NextResponse.json({ data: violations });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Enforcement and Admin can file violation reports
  if (session.user.role !== "ENFORCEMENT" && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Only enforcement staff can report violations" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const isDraft = body.isDraft === true;
    const forceSubmit = body.forceSubmit === true;
    const evidenceFilename = body.evidenceFilename as string | undefined;

    const parsed = createViolationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    // Duplicate detection check
    if (!forceSubmit && !isDraft) {
      const dup = await checkDuplicateReport(parsed.data.plateInput, parsed.data.zoneId);
      if (dup.isDuplicate) {
        return NextResponse.json(
          {
            warning: "POTENTIAL_DUPLICATE",
            message: "A violation for this vehicle was already reported in this zone within the last 2 hours.",
            existingViolationId: dup.existingViolationId,
          },
          { status: 409 }
        );
      }
    }

    const violation = await createViolation(
      parsed.data,
      session.user.id,
      isDraft,
      evidenceFilename
    );

    return NextResponse.json({ data: violation }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to report violation";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

