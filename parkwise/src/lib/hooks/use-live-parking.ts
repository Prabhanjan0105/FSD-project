"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  CampusOccupancyCounters,
  ZoneAvailability,
  SlotWithVehicle,
} from "@/lib/services/slots.service";

export type ConnectionStatus =
  | "connected"
  | "polling"
  | "reconnecting"
  | "stale"
  | "offline";

interface UseLiveParkingOptions {
  zoneId?: string | null;
  pollingIntervalMs?: number;
  driverMode?: boolean;
  statusFilter?: string;
  slotTypeFilter?: string;
}

export function useLiveParking(options?: UseLiveParkingOptions) {
  const {
    zoneId,
    pollingIntervalMs = 5000,
    driverMode = false,
    statusFilter,
    slotTypeFilter,
  } = options || {};

  const [counters, setCounters] = useState<CampusOccupancyCounters | null>(null);
  const [zones, setZones] = useState<ZoneAvailability[]>([]);
  const [slots, setSlots] = useState<SlotWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("reconnecting");
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState<number>(0);

  const eventSourceRef = useRef<EventSource | null>(null);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSuccessTimestampRef = useRef<number>(0);

  // Fetch full slot records for the active zone
  const fetchZoneSlots = useCallback(async (zId: string) => {
    try {
      const q = new URLSearchParams({ zoneId: zId });
      if (driverMode) q.set("driver", "true");
      if (statusFilter && statusFilter !== "ALL") q.set("status", statusFilter);
      if (slotTypeFilter && slotTypeFilter !== "ALL") q.set("slotType", slotTypeFilter);

      const res = await fetch(`/api/parking-slots?${q.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch slots");
      const json = await res.json();
      if (json.data) {
        setSlots(json.data);
      }
    } catch (err) {
      console.warn("Failed to load zone slots", err);
    }
  }, [driverMode, statusFilter, slotTypeFilter]);

  // Standard fetch for polling & initial load
  const fetchSnapshot = useCallback(async () => {
    try {
      const [countersRes, summaryRes] = await Promise.all([
        fetch("/api/parking-slots?counters=true"),
        fetch("/api/parking-slots?summary=true"),
      ]);

      if (!countersRes.ok || !summaryRes.ok) {
        throw new Error("Unable to fetch parking data");
      }

      const countersJson = await countersRes.json();
      const summaryJson = await summaryRes.json();

      if (countersJson.data) setCounters(countersJson.data);
      if (summaryJson.data) setZones(summaryJson.data);

      const now = new Date();
      setLastUpdated(now);
      lastSuccessTimestampRef.current = now.getTime();
      setError(null);
    } catch {
      setError("Unable to connect to live parking service");
      if (Date.now() - lastSuccessTimestampRef.current > 15000) {
        setConnectionStatus("stale");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Manual refresh trigger
  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchSnapshot();
    if (zoneId) {
      await fetchZoneSlots(zoneId);
    }
  }, [fetchSnapshot, fetchZoneSlots, zoneId]);

  // Whenever zoneId or filters change, fetch the slots for that zone
  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (ignore) return;
      if (zoneId) {
        fetchZoneSlots(zoneId);
      } else {
        setSlots([]);
      }
    });
    return () => {
      ignore = true;
    };
  }, [zoneId, fetchZoneSlots]);

  // Timer to calculate seconds since last update & detect stale data
  useEffect(() => {
    const ticker = setInterval(() => {
      if (lastSuccessTimestampRef.current) {
        const diffSec = Math.floor((Date.now() - lastSuccessTimestampRef.current) / 1000);
        setSecondsSinceUpdate(diffSec);
        if (diffSec > 15 && connectionStatus !== "offline") {
          setConnectionStatus("stale");
        }
      }
    }, 1000);
    return () => clearInterval(ticker);
  }, [connectionStatus]);

  // Connect to SSE or Fallback Polling
  useEffect(() => {
    let isSubscribed = true;
    let sse: EventSource | null = null;

    // Start polling fallback helper
    const startPolling = () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      setConnectionStatus("polling");
      pollTimerRef.current = setInterval(async () => {
        if (!isSubscribed) return;
        await fetchSnapshot();
        if (zoneId) {
          await fetchZoneSlots(zoneId);
        }
      }, pollingIntervalMs);
    };

    // Attempt Server-Sent Events first
    if (typeof window !== "undefined" && "EventSource" in window) {
      try {
        sse = new EventSource("/api/parking-slots/live");
        eventSourceRef.current = sse;

        sse.onopen = () => {
          if (!isSubscribed) return;
          setConnectionStatus("connected");
          setError(null);
        };

        sse.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const data = JSON.parse(event.data);
            if (data.counters) setCounters(data.counters);
            if (data.zones) setZones(data.zones);
            const now = new Date();
            setLastUpdated(now);
            lastSuccessTimestampRef.current = now.getTime();
            setConnectionStatus("connected");
            setLoading(false);

            // Refetch active zone slots when live update arrives
            if (zoneId) {
              fetchZoneSlots(zoneId);
            }
          } catch {
            // Heartbeats or parse errors
          }
        };

        sse.onerror = () => {
          if (!isSubscribed) return;
          // If SSE encounters an error, close and switch to polling
          if (sse) {
            sse.close();
            eventSourceRef.current = null;
          }
          startPolling();
        };
      } catch {
        startPolling();
      }
    } else {
      startPolling();
    }

    // Initial snapshot fetch
    Promise.resolve().then(() => {
      if (isSubscribed) {
        fetchSnapshot();
      }
    });

    return () => {
      isSubscribed = false;
      if (sse) {
        sse.close();
        eventSourceRef.current = null;
      }
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [fetchSnapshot, fetchZoneSlots, zoneId, pollingIntervalMs]);

  return {
    counters,
    zones,
    slots,
    loading,
    error,
    lastUpdated,
    connectionStatus,
    isLive: connectionStatus === "connected" || (connectionStatus === "polling" && secondsSinceUpdate <= 10),
    secondsSinceUpdate,
    refresh,
  };
}
