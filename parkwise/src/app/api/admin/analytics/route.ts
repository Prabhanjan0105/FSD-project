import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAdminDashboardAnalytics } from "@/lib/services/analytics.service";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Admin access validation
  if (session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: Admin access required for analytical dashboard" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const timeRange = (searchParams.get("range") ?? "7d") as "today" | "7d" | "30d" | "custom";
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const zoneId = searchParams.get("zoneId") ?? undefined;

  try {
    const analytics = await getAdminDashboardAnalytics({
      timeRange,
      from,
      to,
      zoneId: zoneId === "ALL" ? undefined : zoneId,
    });

    return NextResponse.json({ data: analytics });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load dashboard analytics";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
