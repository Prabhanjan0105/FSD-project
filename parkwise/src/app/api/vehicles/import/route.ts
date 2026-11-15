import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { importVehicles } from "@/lib/services/vehicles.service";
import { vehicleImportRowSchema } from "@/lib/validations";
import { z } from "zod";

const importBatchSchema = z.object({
  rows: z.array(vehicleImportRowSchema).min(1, "At least one vehicle row is required"),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = importBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const result = await importVehicles(parsed.data.rows);
    return NextResponse.json({ data: result });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Vehicle import failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

