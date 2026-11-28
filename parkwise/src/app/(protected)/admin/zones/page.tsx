"use client";

import React, { useState } from "react";
import { Plus, Search, Filter } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Textarea,
  Card,
  CardContent,
} from "@/components/ui";
import { useLiveParking } from "@/lib/hooks/use-live-parking";
import { LiveStatusBadge } from "@/components/parking/live-status-badge";
import { LiveOccupancyKPIs } from "@/components/parking/live-occupancy-kpis";
import { ZoneSummaryCards } from "@/components/parking/zone-summary-cards";
import { ParkingLegend } from "@/components/parking/parking-legend";
import { InteractiveParkingMap } from "@/components/parking/interactive-parking-map";
import { SlotDetailDrawer } from "@/components/parking/slot-detail-drawer";
import { SlotWithVehicle } from "@/lib/services/slots.service";
import { SlotStatus } from "@prisma/client";

export default function AdminZonesPage() {
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [slotTypeFilter, setSlotTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<SlotWithVehicle | null>(null);

  // Add Zone modal state
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mapReference, setMapReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Live parking state hook with SSE + Polling fallback
  const {
    counters,
    zones,
    slots,
    loading,
    lastUpdated,
    connectionStatus,
    secondsSinceUpdate,
    refresh,
  } = useLiveParking({
    zoneId: selectedZoneId,
    statusFilter,
    slotTypeFilter,
    pollingIntervalMs: 5000,
  });

  // Effective zone id and active zone metadata
  const currentZoneId = selectedZoneId || (zones.length > 0 ? zones[0].zoneId : "");
  const activeZone = zones.find((z) => z.zoneId === currentZoneId) || zones[0];

  // Filter slots locally if searching by query
  const displayedSlots = React.useMemo(() => {
    if (!searchQuery.trim()) return slots;
    const q = searchQuery.toUpperCase().trim();
    return slots.filter(
      (s) =>
        s.slotNumber.toUpperCase().includes(q) ||
        (s.vehicle?.displayPlate && s.vehicle.displayPlate.toUpperCase().includes(q)),
    );
  }, [slots, searchQuery]);

  // Admin slot action handler: Update status
  const handleSlotStatusChange = async (
    slotId: string,
    newStatus: SlotStatus,
    expectedCurrentStatus: SlotStatus,
  ) => {
    const res = await fetch(`/api/parking-slots/${slotId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: newStatus,
        expectedCurrentStatus,
      }),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to update slot status");
    }

    if (json.data) {
      setSelectedSlot(json.data);
    }
    refresh();
  };

  // Admin slot action handler: Release vehicle
  const handleReleaseSlot = async (slotId: string) => {
    const res = await fetch(`/api/parking-slots/${slotId}/release`, {
      method: "POST",
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to release vehicle from slot");
    }

    if (json.data) {
      setSelectedSlot(json.data);
    }
    refresh();
  };

  // Add new zone form submission
  async function handleCreateZone(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/parking-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim() || undefined,
          mapReference: mapReference.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error || "Failed to create zone");
        setSaving(false);
        return;
      }

      setShowModal(false);
      setCode("");
      setName("");
      setDescription("");
      setMapReference("");
      refresh();
    } catch {
      setModalError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              📍 Campus Parking Zones & Live Map
            </h1>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700">
              Operations
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Real-time bay occupancy, facility traffic controls, and architectural parking lot layout.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <LiveStatusBadge
            connectionStatus={connectionStatus}
            lastUpdated={lastUpdated}
            secondsSinceUpdate={secondsSinceUpdate}
            onRefresh={refresh}
          />
          <Button
            onClick={() => setShowModal(true)}
            className="rounded-xl gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" /> Add Zone
          </Button>
        </div>
      </div>

      {/* Live Campus Occupancy Counters */}
      <LiveOccupancyKPIs counters={counters} loading={loading} />

      {/* Zone Summary Cards */}
      <ZoneSummaryCards
        zones={zones}
        selectedZone={selectedZoneId}
        onSelectZone={(zId) => setSelectedZoneId(zId || "zone-a1")}
      />

      {/* Interactive Controls & Filters */}
      <Card className="rounded-3xl border border-slate-200/80 shadow-sm bg-white/90 backdrop-blur-sm">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Zone Selector Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" /> Zone:
              </span>
              {zones.map((z) => (
                <button
                  key={z.zoneId}
                  type="button"
                  onClick={() => setSelectedZoneId(z.zoneId)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    selectedZoneId === z.zoneId
                      ? "bg-slate-900 text-white shadow-md shadow-slate-900/20"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {z.zoneCode} • {z.zoneName.split(" ")[0]} ({z.available} free)
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search Bay (e.g. A03) or Plate..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 rounded-xl text-xs bg-slate-50/70 border-slate-200"
              />
            </div>
          </div>

          {/* Secondary Filters: Status & Type */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
            {/* Status Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400 font-semibold mr-1">Status:</span>
              {[
                { id: "ALL", label: "All Bays" },
                { id: "AVAILABLE", label: "🟢 Available" },
                { id: "OCCUPIED", label: "🔴 Occupied" },
                { id: "RESERVED", label: "🟡 Reserved" },
                { id: "OUT_OF_SERVICE", label: "⚫ Closed" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                    statusFilter === st.id
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Bay Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold mr-1">Type:</span>
              {[
                { id: "ALL", label: "All Types" },
                { id: "STANDARD", label: "Standard" },
                { id: "ACCESSIBLE", label: "♿ Accessible" },
                { id: "EV", label: "⚡ EV Charging" },
              ].map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setSlotTypeFilter(tp.id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                    slotTypeFilter === tp.id
                      ? "bg-slate-800 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend & Layout Instructions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ParkingLegend />
        <div className="text-xs text-slate-500 font-medium">
          💡 Click any bay to inspect vehicle info, toggle maintenance, or view internal lot guidance.
        </div>
      </div>

      {/* Interactive Parking Map */}
      <InteractiveParkingMap
        slots={displayedSlots}
        zoneName={activeZone?.zoneName || "Main Facility"}
        zoneCode={activeZone?.zoneCode || "A1"}
        selectedSlotId={selectedSlot?.id || null}
        onSelectSlot={(slot) => setSelectedSlot(slot)}
      />

      {/* Selected Slot Information Drawer */}
      <SlotDetailDrawer
        slot={selectedSlot}
        zoneName={activeZone?.zoneName || "Campus Zone"}
        zoneCode={activeZone?.zoneCode || "A1"}
        isAdmin={true}
        onClose={() => setSelectedSlot(null)}
        onStatusChange={handleSlotStatusChange}
        onReleaseSlot={handleReleaseSlot}
      />

      {/* Add Parking Zone Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900">Add Parking Zone</h3>
            <p className="text-xs text-slate-500 mt-1">
              Configure a new campus enforcement sector and parking capacity
            </p>

            {modalError && (
              <div className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateZone} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="code">Zone Code (e.g. A2, D1)</Label>
                <Input
                  id="code"
                  placeholder="A2"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="uppercase font-mono rounded-xl mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="name">Zone Name</Label>
                <Input
                  id="name"
                  placeholder="e.g. Science Complex Annex"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-xl mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Permitted vehicles, hours, visitor allocation..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="rounded-xl mt-1"
                />
              </div>

              <div>
                <Label htmlFor="mapRef">Map Reference / Grid (optional)</Label>
                <Input
                  id="mapRef"
                  placeholder="e.g. Grid E-3, Building 4"
                  value={mapReference}
                  onChange={(e) => setMapReference(e.target.value)}
                  className="rounded-xl mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving || !code.trim() || !name.trim()}
                  className="rounded-xl font-bold bg-blue-600 text-white"
                >
                  {saving ? "Creating..." : "Create Zone"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
