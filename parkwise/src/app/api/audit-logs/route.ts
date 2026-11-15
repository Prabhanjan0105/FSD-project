import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAuditLogs } from "@/lib/services/audit.service";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Admin and Reviewer can view audit trails
  if (session.user.role !== "ADMIN" && session.user.role !== "REVIEWER") {
    return NextResponse.json({ error: "Forbidden: Admin or Reviewer access required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType") ?? undefined;
  const entityId = searchParams.get("entityId") ?? undefined;

  const logs = await getAuditLogs(entityType, entityId);
  return NextResponse.json({ data: logs });
}

