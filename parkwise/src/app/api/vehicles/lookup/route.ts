import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { findVehicleByPlate } from "@/lib/services/vehicles.service";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const plate = searchParams.get("plate");
  if (!plate) {
    return NextResponse.json({ error: "Plate query param is required" }, { status: 400 });
  }

  const vehicle = await findVehicleByPlate(plate);
  if (!vehicle) {
    return NextResponse.json({ found: false, vehicle: null });
  }

  // Privacy rule from spec: Do not expose unnecessary personal info to enforcement field staff
  return NextResponse.json({
    found: true,
    vehicle: {
      id: vehicle.id,
      displayPlate: vehicle.displayPlate,
      normalizedPlate: vehicle.normalizedPlate,
      vehicleType: vehicle.vehicleType,
      permitStatus: vehicle.permitStatus,
      allowedZone: vehicle.allowedZone
        ? { id: vehicle.allowedZone.id, code: vehicle.allowedZone.code, name: vehicle.allowedZone.name }
        : null,
      permitValidUntil: vehicle.permitValidUntil,
      isExpired: vehicle.permitValidUntil ? new Date() > new Date(vehicle.permitValidUntil) : false,
    },
  });
}

