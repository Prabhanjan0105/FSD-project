import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/auth/permissions";
import { assignVehicleToSlot } from "@/lib/services/slots.service";

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/parking-slots/[id]/assign">,
) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = (session.user as { role?: string }).role ?? "OWNER";
  if (!hasPermission(role as "ADMIN", "zones:update")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await request.json();
  const { vehicleId } = body as { vehicleId: string };

  if (!vehicleId) {
    return Response.json(
      { error: "vehicleId is required" },
      { status: 400 },
    );
  }

  try {
    const result = await assignVehicleToSlot(id, vehicleId);
    return Response.json({ data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Assignment failed";
    const statusCode = message.includes("already parked") ? 409 : 400;
    return Response.json({ error: message }, { status: statusCode });
  }
}
