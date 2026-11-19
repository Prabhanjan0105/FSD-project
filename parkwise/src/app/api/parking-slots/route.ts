import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import {
  getSlotsByZone,
  searchSlots,
  getZoneAvailabilitySummary,
} from "@/lib/services/slots.service";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const zoneId = url.searchParams.get("zoneId");
  const search = url.searchParams.get("search");
  const summary = url.searchParams.get("summary");

  try {
    if (summary === "true") {
      const data = await getZoneAvailabilitySummary();
      return Response.json({ data });
    }

    if (search) {
      const data = await searchSlots(search);
      return Response.json({ data });
    }

    if (zoneId) {
      const data = await getSlotsByZone(zoneId);
      return Response.json({ data });
    }

    // Default: return availability summary
    const data = await getZoneAvailabilitySummary();
    return Response.json({ data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    return Response.json({ error: message }, { status: 500 });
  }
}
