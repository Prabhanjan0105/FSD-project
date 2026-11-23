import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import {
  getSlotsByZone,
  searchSlots,
  getZoneAvailabilitySummary,
  getCampusOccupancyCounters,
  SlotFilterOptions,
} from "@/lib/services/slots.service";
import { SlotStatus, SlotType } from "@prisma/client";

export async function GET(request: NextRequest) {
  const session = await auth();
  const url = new URL(request.url);

  const zoneId = url.searchParams.get("zoneId");
  const search = url.searchParams.get("search");
  const summary = url.searchParams.get("summary");
  const counters = url.searchParams.get("counters");
  const statusParam = url.searchParams.get("status");
  const slotTypeParam = url.searchParams.get("slotType");
  const driverMode = url.searchParams.get("driver") === "true";

  // Public/Driver requests are allowed for read-only availability and sanitized slot info.
  // Sensitive vehicle registration info is hidden for non-admins or when driver=true.
  const role = session?.user?.role as string | undefined;
  const isAdminOrEnforcement = role === "ADMIN" || role === "ENFORCEMENT";
  const sanitizeForDriver = !isAdminOrEnforcement || driverMode;

  try {
    if (counters === "true") {
      const data = await getCampusOccupancyCounters();
      return Response.json({ data });
    }

    if (summary === "true") {
      const data = await getZoneAvailabilitySummary();
      return Response.json({ data });
    }

    if (search) {
      const data = await searchSlots(search, sanitizeForDriver);
      return Response.json({ data });
    }

    if (zoneId) {
      const options: SlotFilterOptions = {
        sanitizeForDriver,
      };
      if (statusParam && Object.values(SlotStatus).includes(statusParam as SlotStatus)) {
        options.status = statusParam as SlotStatus;
      }
      if (slotTypeParam && Object.values(SlotType).includes(slotTypeParam as SlotType)) {
        options.slotType = slotTypeParam as SlotType;
      }

      const data = await getSlotsByZone(zoneId, options);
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
