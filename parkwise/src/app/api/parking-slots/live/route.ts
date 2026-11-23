import { NextRequest } from "next/server";
import {
  getCampusOccupancyCounters,
  getZoneAvailabilitySummary,
  subscribeToSlotUpdates,
} from "@/lib/services/slots.service";

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial data immediately on connect
      try {
        const [counters, zones] = await Promise.all([
          getCampusOccupancyCounters(),
          getZoneAvailabilitySummary(),
        ]);
        const initialPayload = JSON.stringify({
          type: "INITIAL",
          counters,
          zones,
          timestamp: new Date().toISOString(),
        });
        controller.enqueue(encoder.encode(`data: ${initialPayload}\n\n`));
      } catch (err) {
        console.error("SSE initial payload error", err);
      }

      // Heartbeat comment every 15s to keep HTTP connection alive through proxies
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat ${Date.now()}\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      // Subscribe to slot status updates
      const unsubscribe = subscribeToSlotUpdates(async () => {
        try {
          const [counters, zones] = await Promise.all([
            getCampusOccupancyCounters(),
            getZoneAvailabilitySummary(),
          ]);
          const updatePayload = JSON.stringify({
            type: "UPDATE",
            counters,
            zones,
            timestamp: new Date().toISOString(),
          });
          controller.enqueue(encoder.encode(`data: ${updatePayload}\n\n`));
        } catch (err) {
          console.error("SSE push error", err);
        }
      });

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
