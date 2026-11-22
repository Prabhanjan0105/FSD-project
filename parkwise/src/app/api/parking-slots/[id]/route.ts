import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/auth/permissions";
import {
  getSlotById,
  updateSlotStatus,
} from "@/lib/services/slots.service";
import { SlotStatus } from "@prisma/client";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/parking-slots/[id]">,
) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const slot = await getSlotById(id);
  if (!slot) {
    return Response.json({ error: "Slot not found" }, { status: 404 });
  }
  return Response.json({ data: slot });
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/parking-slots/[id]">,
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
  const { status, expectedCurrentStatus } = body as {
    status: string;
    expectedCurrentStatus?: string;
  };

  if (!status || !Object.values(SlotStatus).includes(status as SlotStatus)) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const updated = await updateSlotStatus(
      id,
      status as SlotStatus,
      expectedCurrentStatus as SlotStatus | undefined,
    );
    return Response.json({ data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Update failed";
    const statusCode = message.includes("Conflict") ? 409 : 400;
    return Response.json({ error: message }, { status: statusCode });
  }
}
