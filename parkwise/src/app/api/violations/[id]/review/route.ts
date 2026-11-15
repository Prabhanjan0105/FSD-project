import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { reviewViolation } from "@/lib/services/violations.service";
import { createReviewSchema } from "@/lib/validations";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Reviewers and Admins can review
  if (session.user.role !== "REVIEWER" && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Reviewer access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = createReviewSchema.safeParse({ ...body, violationId: id });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const updated = await reviewViolation(parsed.data, session.user.id);
    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Review decision failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

