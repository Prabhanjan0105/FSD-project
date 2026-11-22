import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/auth/permissions";
import { releaseSlot } from "@/lib/services/slots.service";

export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/parking-slots/[id]/release">,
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

  try {
    const result = await releaseSlot(id);
    return Response.json({ data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Release failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
