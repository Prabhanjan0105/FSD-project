import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getVehicles, createVehicle } from "@/lib/services/vehicles.service";
import { createVehicleSchema } from "@/lib/validations";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;

  const vehicles = await getVehicles(q);
  return NextResponse.json({ data: vehicles });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createVehicleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const veh = await createVehicle(parsed.data);
    return NextResponse.json({ data: veh }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create vehicle";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

