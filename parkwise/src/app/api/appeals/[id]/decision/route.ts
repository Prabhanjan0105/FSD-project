import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { decideAppeal } from "@/lib/services/appeals.service";
import { decideAppealSchema } from "@/lib/validations";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "REVIEWER" && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Reviewer access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = decideAppealSchema.safeParse({ ...body, appealId: id });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const appeal = await decideAppeal(parsed.data, session.user.id);
    return NextResponse.json({ data: appeal });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Appeal decision failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

