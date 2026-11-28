"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Car,
  Compass,
  Zap,
  Accessibility,
  Navigation,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useLiveParking } from "@/lib/hooks/use-live-parking";
import { LiveStatusBadge } from "@/components/parking/live-status-badge";
import { InteractiveParkingMap } from "@/components/parking/interactive-parking-map";
import { SlotWithVehicle } from "@/lib/services/slots.service";
import { SlotStatus, SlotType } from "@prisma/client";

export default function FindParkingPage() {
  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "ACCESSIBLE" | "EV">("ALL");
  const [selectedSlot, setSelectedSlot] = useState<SlotWithVehicle | null>(null);
  const [sortBy, setSortBy] = useState<"MOST_AVAILABLE" | "LEAST_BUSY">("MOST_AVAILABLE");

  // Determine effective zone ID (or first available zone)
  const effectiveZoneId = selectedZoneId;

  // Connect live data with driver mode (sanitizes private vehicle details)
  const {
    counters,
    zones,
    slots,
    lastUpdated,
    connectionStatus,
    secondsSinceUpdate,
    refresh,
  } = useLiveParking({
    zoneId: effectiveZoneId || (undefined as unknown as string),
    driverMode: true,
    pollingIntervalMs: 5000,
  });

  // Active Zone metadata
  const currentZoneId = effectiveZoneId || (zones.length > 0 ? zones[0].zoneId : "");
  const activeZone = zones.find((z) => z.zoneId === currentZoneId) || zones[0];

  // Filter available bays in active zone
  const availableBays = useMemo(() => {
    return slots.filter((s) => {
      if (s.status !== SlotStatus.AVAILABLE) return false;
      if (typeFilter === "ACCESSIBLE" && s.slotType !== SlotType.ACCESSIBLE) return false;
      if (typeFilter === "EV" && s.slotType !== SlotType.EV) return false;
      return true;
    });
  }, [slots, typeFilter]);

  // Sorted zones for zone discovery
  const sortedZones = useMemo(() => {
    const list = [...zones];
    if (sortBy === "MOST_AVAILABLE") {
      return list.sort((a, b) => b.available - a.available);
    }
    return list.sort((a, b) => a.occupancyPercent - b.occupancyPercent);
  }, [zones, sortBy]);

  // Handle slot selection (only available slots allowed for drivers)
  const handleSelectSlot = (slot: SlotWithVehicle) => {
    if (slot.status !== SlotStatus.AVAILABLE) {
      return; // Cannot select occupied or out-of-service bays
    }
    setSelectedSlot(slot);
  };

  // Turn-by-turn indoor route description
  const aisleLaneNumber = selectedSlot ? Math.ceil((selectedSlot.position || 1) / 5) : 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/25">
              <Car className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-white">
                  ParkWise
                </span>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                  Driver Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-400 -mt-0.5">
                Campus Live Parking & Wayfinding
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LiveStatusBadge
              connectionStatus={connectionStatus}
              lastUpdated={lastUpdated}
              secondsSinceUpdate={secondsSinceUpdate}
              onRefresh={refresh}
              className="hidden sm:flex"
            />
            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-8 py-6 space-y-8">
        {/* Hero Availability Summary */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/30 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-400/20 px-3 py-1 text-xs font-semibold text-blue-300">
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                Live Campus Parking Discovery
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Find an Open Parking Spot
              </h1>
              <p className="text-sm text-slate-300 max-w-xl">
                Real-time bay sensor status across all campus parking decks. Select your target zone and reserve guidance right to your bay.
              </p>
            </div>

            {/* Live Metrics Display */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center min-w-[120px]">
                <span className="text-3xl font-black text-emerald-400">
                  {counters?.available ?? "..."}
                </span>
                <span className="block text-xs font-bold text-slate-300 mt-0.5">
                  Spaces Open
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center min-w-[120px]">
                <span className="text-3xl font-black text-white">
                  {counters?.total ?? "..."}
                </span>
                <span className="block text-xs font-medium text-slate-400 mt-0.5">
                  Total Capacity
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center min-w-[120px]">
                <span className="text-3xl font-black text-blue-400">
                  {counters?.occupancyPercent ?? 0}%
                </span>
                <span className="block text-xs font-medium text-slate-400 mt-0.5">
                  Filled Today
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Zone Discovery */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Compass className="h-5 w-5 text-blue-400" />
                1. Select Parking Zone
              </h2>
              <p className="text-xs text-slate-400">
                Choose a parking facility to see live row layouts and bay availability
              </p>
            </div>

            {/* Sorting controls */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Sort By:</span>
              <button
                type="button"
                onClick={() => setSortBy("MOST_AVAILABLE")}
                className={`rounded-xl px-3 py-1 font-bold transition-colors cursor-pointer ${
                  sortBy === "MOST_AVAILABLE"
                    ? "bg-blue-600 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                Most Available
              </button>
              <button
                type="button"
                onClick={() => setSortBy("LEAST_BUSY")}
                className={`rounded-xl px-3 py-1 font-bold transition-colors cursor-pointer ${
                  sortBy === "LEAST_BUSY"
                    ? "bg-blue-600 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                Least Congested
              </button>
            </div>
          </div>

          {/* Zone Discovery Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {sortedZones.map((z) => {
              const isSelected = selectedZoneId === z.zoneId;
              const isFull = z.status === "FULL" || z.available === 0;

              return (
                <button
                  key={z.zoneId}
                  type="button"
                  onClick={() => {
                    setSelectedZoneId(z.zoneId);
                    setSelectedSlot(null); // Clear selected slot when zone changes
                  }}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-blue-500 bg-gradient-to-b from-blue-950/80 to-slate-900 shadow-lg shadow-blue-500/20 ring-2 ring-blue-500/40"
                      : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-black px-2 py-0.5 rounded-lg bg-white/10 text-white">
                        {z.zoneCode}
                      </span>
                      <span
                        className={`text-xs font-black px-2 py-0.5 rounded-full ${
                          isFull
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : z.status === "LIMITED"
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        }`}
                      >
                        {z.status || "AVAILABLE"}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-white group-hover:text-blue-300 transition-colors">
                      {z.zoneName}
                    </h3>

                    {/* Progress bar */}
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFull
                            ? "bg-rose-500"
                            : z.occupancyPercent >= 75
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${z.occupancyPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                    <span className="font-black text-emerald-400 text-sm">
                      {z.available} free
                    </span>
                    <span className="text-slate-400 font-medium">
                      {z.total} capacity
                    </span>
                  </div>

                  {/* Special tags */}
                  {((z.accessibleAvailable || 0) > 0 || (z.evAvailable || 0) > 0) && (
                    <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
                      {(z.accessibleAvailable || 0) > 0 && (
                        <span className="text-sky-300 font-bold flex items-center gap-0.5">
                          <Accessibility className="h-3 w-3" /> {z.accessibleAvailable}
                        </span>
                      )}
                      {(z.evAvailable || 0) > 0 && (
                        <span className="text-emerald-300 font-bold flex items-center gap-0.5">
                          <Zap className="h-3 w-3" /> {z.evAvailable}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Interactive Bay Selection & Internal Navigation */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Navigation className="h-5 w-5 text-indigo-400" />
                2. Pick an Open Bay in {activeZone?.zoneName || "Zone"}
              </h2>
              <p className="text-xs text-slate-400">
                Click any green bay to highlight your parking spot and view turn-by-turn facility guidance
              </p>
            </div>

            {/* Quick Type Filter Tabs */}
            <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-1 text-xs">
              <button
                type="button"
                onClick={() => setTypeFilter("ALL")}
                className={`rounded-xl px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  typeFilter === "ALL"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All Open Bays ({slots.filter((s) => s.status === SlotStatus.AVAILABLE).length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("ACCESSIBLE")}
                className={`rounded-xl px-3 py-1.5 font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  typeFilter === "ACCESSIBLE"
                    ? "bg-sky-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Accessibility className="h-3.5 w-3.5" /> Accessible
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("EV")}
                className={`rounded-xl px-3 py-1.5 font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  typeFilter === "EV"
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Zap className="h-3.5 w-3.5" /> EV Charging
              </button>
            </div>
          </div>

          {/* If a bay is selected, show the internal guidance banner */}
          {selectedSlot && (
            <div className="rounded-3xl border-2 border-emerald-500/50 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-indigo-950/60 p-5 shadow-2xl space-y-3 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 font-black text-xl shadow-lg shadow-emerald-500/30">
                    #{selectedSlot.slotNumber}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        Destination Bay Selected
                      </span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-400">
                        OPEN
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      {activeZone?.zoneName} • Row {selectedSlot.row} • Stall #{selectedSlot.position}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(null)}
                    className="rounded-xl border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              {/* Turn-by-Turn Indoor Lot Wayfinding */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <Navigation className="h-3.5 w-3.5" /> INTERNAL PARKING WAYFINDING
                  </span>
                  <span className="text-slate-400 text-[11px] font-sans">
                    Approx. 2 min drive from gate
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-200">
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300">
                    1. Gate 1 Entry
                  </span>
                  <ArrowRight className="h-3 w-3 text-emerald-400" />
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300">
                    2. North Main Aisle
                  </span>
                  <ArrowRight className="h-3 w-3 text-emerald-400" />
                  <span className="rounded-lg bg-blue-900/60 border border-blue-500/40 px-2.5 py-1 text-blue-300 font-bold">
                    3. Turn into Lane {aisleLaneNumber}
                  </span>
                  <ArrowRight className="h-3 w-3 text-emerald-400" />
                  <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white font-black shadow-md">
                    4. Bay {selectedSlot.slotNumber} (Your Stall)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  ⚠️ Note: Indoor facility navigation only. Follow posted campus speed signs (10 MPH).
                </p>
              </div>
            </div>
          )}

          {/* Interactive Map view with highlighted target slot */}
          <InteractiveParkingMap
            slots={slots}
            zoneName={activeZone?.zoneName || "Main Facility"}
            zoneCode={activeZone?.zoneCode || "A1"}
            selectedSlotId={selectedSlot?.id || null}
            targetNavigationSlotId={selectedSlot?.id || null}
            onSelectSlot={handleSelectSlot}
            readOnly={false}
          />
        </section>

        {/* Section 3: Available Spots Quick Picker */}
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">
                Available Bays in {activeZone?.zoneName} ({availableBays.length})
              </h3>
              <p className="text-xs text-slate-400">
                Click any available stall below to route to it on the interactive map
              </p>
            </div>
          </div>

          {availableBays.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
              <ShieldAlert className="h-8 w-8 text-amber-400 mx-auto mb-2" />
              No currently available bays matching this filter in this zone. Try another zone above!
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableBays.slice(0, 30).map((bay) => {
                const isSelected = selectedSlot?.id === bay.id;

                return (
                  <button
                    key={bay.id}
                    type="button"
                    onClick={() => handleSelectSlot(bay)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-mono font-bold transition-all cursor-pointer ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 scale-105"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                    }`}
                  >
                    <span>{bay.slotNumber}</span>
                    {bay.slotType === SlotType.ACCESSIBLE && (
                      <Accessibility className="h-3 w-3 text-sky-400" />
                    )}
                    {bay.slotType === SlotType.EV && (
                      <Zap className="h-3 w-3 text-emerald-300" />
                    )}
                  </button>
                );
              })}
              {availableBays.length > 30 && (
                <span className="flex items-center px-3 text-xs text-slate-400 font-medium">
                  + {availableBays.length - 30} more bays in map above
                </span>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-white/10 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <p>ParkWise Campus Parking Discovery • Ground Level Sensors & Automatic Allocation</p>
      </footer>
    </div>
  );
}
