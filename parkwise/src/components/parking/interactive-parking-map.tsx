"use client";

import { useMemo } from "react";
import { SlotWithVehicle } from "@/lib/services/slots.service";
import { SlotStatus, SlotType } from "@prisma/client";
import { Car, Zap, Accessibility, Navigation } from "lucide-react";

interface InteractiveParkingMapProps {
  slots: SlotWithVehicle[];
  zoneName: string;
  zoneCode: string;
  selectedSlotId: string | null;
  onSelectSlot: (slot: SlotWithVehicle) => void;
  targetNavigationSlotId?: string | null;
  readOnly?: boolean;
}

export function InteractiveParkingMap({
  slots,
  zoneName,
  zoneCode,
  selectedSlotId,
  onSelectSlot,
  targetNavigationSlotId,
}: InteractiveParkingMapProps) {
  // Group slots by row (e.g. "A", "B", "C", ...)
  // Keep the layout order strictly deterministic so status updates NEVER rearrange bays!
  const rows = useMemo(() => {
    const rowMap = new Map<string, SlotWithVehicle[]>();
    for (const slot of slots) {
      if (!rowMap.has(slot.row)) {
        rowMap.set(slot.row, []);
      }
      rowMap.get(slot.row)!.push(slot);
    }
    // Sort rows alphabetically, and positions numerically
    return Array.from(rowMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([rowLabel, rowSlots]) => ({
        rowLabel,
        slots: rowSlots.sort((a, b) => a.position - b.position),
      }));
  }, [slots]);

  // Color helper based on slot status
  const getSlotColor = (slot: SlotWithVehicle, isSelected: boolean) => {
    if (isSelected) {
      return "ring-4 ring-blue-500 ring-offset-2 ring-offset-slate-900 border-white shadow-xl scale-[1.03] z-20";
    }

    switch (slot.status) {
      case SlotStatus.AVAILABLE:
        return "bg-emerald-500/90 hover:bg-emerald-400 border-emerald-400 text-white shadow-emerald-500/20";
      case SlotStatus.OCCUPIED:
        return "bg-rose-600/90 hover:bg-rose-500 border-rose-500 text-white shadow-rose-600/20";
      case SlotStatus.RESERVED:
        return "bg-amber-400 hover:bg-amber-300 border-amber-300 text-slate-900 shadow-amber-400/20";
      case SlotStatus.OUT_OF_SERVICE:
      default:
        return "bg-slate-600 hover:bg-slate-500 border-slate-500 text-slate-300 shadow-none";
    }
  };

  const isTargetNav = (slotId: string) => targetNavigationSlotId === slotId;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 shadow-2xl p-4 sm:p-6 text-white">
      {/* Parking Facility Header Banner */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 shadow-inner font-black text-lg">
            {zoneCode}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white tracking-wide">
                {zoneName}
              </h3>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                Ground Level
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Interactive Architectural Deck • {slots.length} Total Bays
            </p>
          </div>
        </div>

        {/* Entrance / Exit Indicators */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            <span>🟢 ENTRANCE 1</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-400">
            <span>🔴 EXIT A</span>
          </div>
        </div>
      </div>

      {/* Realistic Parking Lot Surface */}
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[680px] space-y-6">
          {/* North Main Circulation Aisle */}
          <div className="relative flex items-center justify-between rounded-xl bg-slate-950/80 border border-slate-800/80 px-6 py-2.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
              <span className="text-emerald-400">▲</span> MAIN ENTRY LANE NORTH
            </div>
            {/* Road center dashed line */}
            <div className="hidden sm:block flex-1 mx-8 border-b-2 border-dashed border-amber-400/40" />
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
              <span className="rounded bg-slate-800 px-2 py-0.5 text-amber-300 font-bold">
                SPEED 10 MPH
              </span>
              <span>ONE WAY ➔</span>
            </div>
          </div>

          {/* Parking Rows & Driving Lanes */}
          <div className="space-y-6">
            {rows.map((rowGroup, rowIndex) => {
              const isEvenRow = rowIndex % 2 === 1;

              return (
                <div key={rowGroup.rowLabel} className="space-y-3">
                  {/* Row of Parking Bays */}
                  <div className="flex items-center gap-3">
                    {/* Row Label Badge */}
                    <div className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-black text-slate-200 shadow-sm">
                      {rowGroup.rowLabel}
                    </div>

                    {/* Bays */}
                    <div className="grid flex-1 grid-cols-5 sm:grid-cols-10 gap-2">
                      {rowGroup.slots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id;
                        const isTarget = isTargetNav(slot.id);

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => onSelectSlot(slot)}
                            className={`group relative flex flex-col items-center justify-between rounded-xl border-2 p-2 h-20 transition-all duration-200 cursor-pointer ${getSlotColor(
                              slot,
                              isSelected,
                            )} ${
                              isTarget
                                ? "ring-4 ring-amber-400 ring-offset-2 ring-offset-slate-950 animate-bounce"
                                : ""
                            }`}
                          >
                            {/* White Parking Stall Marker Lines (left & right borders) */}
                            <div className="absolute inset-y-1 left-0.5 w-[2px] bg-white/30 rounded-full" />
                            <div className="absolute inset-y-1 right-0.5 w-[2px] bg-white/30 rounded-full" />

                            {/* Slot ID Badge */}
                            <div className="flex w-full items-center justify-between">
                              <span className="font-mono text-[11px] font-black tracking-tight">
                                {slot.slotNumber}
                              </span>

                              {/* Special Accessibility or EV Icons */}
                              {slot.slotType === SlotType.ACCESSIBLE && (
                                <span title="Accessible Parking">
                                  <Accessibility className="h-3 w-3 text-sky-200" />
                                </span>
                              )}
                              {slot.slotType === SlotType.EV && (
                                <span title="EV Charging Bay">
                                  <Zap className="h-3 w-3 text-emerald-200" />
                                </span>
                              )}
                            </div>

                            {/* Middle Bay Graphic: Vehicle Silhouette or Status Icon */}
                            <div className="my-auto flex items-center justify-center">
                              {slot.status === SlotStatus.OCCUPIED ? (
                                <div className="flex flex-col items-center">
                                  <Car className="h-5 w-5 text-white/90 drop-shadow-sm" />
                                  {slot.vehicle?.displayPlate && (
                                    <span className="mt-0.5 max-w-[55px] truncate font-mono text-[9px] font-bold text-white/90">
                                      {slot.vehicle.displayPlate}
                                    </span>
                                  )}
                                </div>
                              ) : slot.status === SlotStatus.AVAILABLE ? (
                                <span className="text-[10px] font-black text-emerald-100 tracking-wider uppercase opacity-80 group-hover:opacity-100">
                                  OPEN
                                </span>
                              ) : slot.status === SlotStatus.RESERVED ? (
                                <span className="text-[9px] font-bold text-amber-950 tracking-tighter">
                                  RESERVED
                                </span>
                              ) : (
                                <span className="text-[9px] font-semibold text-slate-300">
                                  CLOSED
                                </span>
                              )}
                            </div>

                            {/* Internal Navigation Target Indicator */}
                            {isTarget && (
                              <div className="absolute -top-3 -right-2 flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold text-slate-950 shadow-md">
                                <Navigation className="h-2.5 w-2.5" />
                                DEST
                              </div>
                            )}

                            {/* Bottom Stall Buffer Stop */}
                            <div className="h-1 w-8 rounded-full bg-white/30" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Driving Lane between pairs of rows */}
                  {isEvenRow && rowIndex < rows.length - 1 && (
                    <div className="relative my-3 flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800/80 px-8 py-2">
                      <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                        <span className="text-blue-400">◀</span>
                        <span>LANE {Math.ceil((rowIndex + 1) / 2)}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-[11px] text-slate-400">
                          DRIVE SLOWLY • PEDESTRIAN PRIORITY
                        </span>
                      </div>
                      <div className="hidden sm:block flex-1 mx-8 border-b-2 border-dashed border-amber-400/30" />
                      <div className="text-xs font-mono text-slate-400">
                        <span>▶ AISLE WAY</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* South Exit Lane */}
          <div className="relative mt-6 flex items-center justify-between rounded-xl bg-slate-950/80 border border-slate-800/80 px-6 py-2.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
              <span className="text-amber-400">▼</span> SOUTH EXIT LANE
            </div>
            <div className="hidden sm:block flex-1 mx-8 border-b-2 border-dashed border-amber-400/40" />
            <div className="text-[11px] font-mono text-slate-400">
              TO CAMPUS PERIMETER ROAD ➔
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
