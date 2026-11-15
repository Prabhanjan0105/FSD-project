import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createAppeal } from "@/lib/services/appeals.service";
import { createAppealSchema } from "@/lib/validations";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = createAppealSchema.safeParse({ ...body, violationId: id });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const appeal = await createAppeal(parsed.data, session.user.id);
    return NextResponse.json({ data: appeal }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Appeal submission failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

