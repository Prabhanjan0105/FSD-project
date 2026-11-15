import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getZones, createZone } from "@/lib/services/zones.service";
import { createParkingZoneSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const zones = await getZones();
  return NextResponse.json({ data: zones });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createParkingZoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const zone = await createZone(parsed.data);
    return NextResponse.json({ data: zone }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create zone";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

