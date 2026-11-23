"use client";

import { useState } from "react";
import { SlotWithVehicle } from "@/lib/services/slots.service";
import { SlotStatus, SlotType } from "@prisma/client";
import {
  X,
  Car,
  Clock,
  Shield,
  Zap,
  Accessibility,
  Navigation,
  CheckCircle,
  AlertOctagon,
  Ban,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui";

interface SlotDetailDrawerProps {
  slot: SlotWithVehicle | null;
  zoneName: string;
  zoneCode: string;
  onClose: () => void;
  isAdmin?: boolean;
  onStatusChange?: (
    slotId: string,
    newStatus: SlotStatus,
    expectedCurrentStatus: SlotStatus,
  ) => Promise<void>;
  onReleaseSlot?: (slotId: string) => Promise<void>;
  onNavigateToSlot?: (slot: SlotWithVehicle) => void;
}

export function SlotDetailDrawer({
  slot,
  zoneName,
  zoneCode,
  onClose,
  isAdmin = false,
  onStatusChange,
  onReleaseSlot,
  onNavigateToSlot,
}: SlotDetailDrawerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!slot) return null;

  const formattedCheckIn = slot.entryTime
    ? new Date(slot.entryTime).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const handleToggleOutOfService = async () => {
    if (!onStatusChange) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const nextStatus =
        slot.status === SlotStatus.OUT_OF_SERVICE
          ? SlotStatus.AVAILABLE
          : SlotStatus.OUT_OF_SERVICE;
      await onStatusChange(slot.id, nextStatus, slot.status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update slot");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async () => {
    if (!onReleaseSlot) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await onReleaseSlot(slot.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to release vehicle");
    } finally {
      setSubmitting(false);
    }
  };

  // Turn-by-turn guidance description
  const aisleLaneNumber = Math.ceil((slot.position || 1) / 5);
  const navigationRouteText = `Gate 1 Entrance ➔ Circulation Lane North ➔ Lane ${aisleLaneNumber} ➔ Row ${slot.row} ➔ Bay ${slot.slotNumber}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/50 backdrop-blur-xs p-3 sm:p-4">
      <div
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl p-6 transition-all"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-700">
                {zoneCode} • Row {slot.row}
              </span>
              <span className="font-mono text-xl font-black text-slate-900">
                Slot #{slot.slotNumber}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 font-medium">
              {zoneName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {actionError && (
          <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
            {actionError}
          </div>
        )}

        {/* Status & Type Details */}
        <div className="mt-4 space-y-4">
          {/* Main Status Pill */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 border border-slate-100">
            <span className="text-xs font-semibold text-slate-500">Current Status</span>
            <div>
              {slot.status === SlotStatus.AVAILABLE && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> Available to Park
                </span>
              )}
              {slot.status === SlotStatus.OCCUPIED && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                  <Car className="h-3.5 w-3.5 text-rose-600" /> Occupied
                </span>
              )}
              {slot.status === SlotStatus.RESERVED && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <Shield className="h-3.5 w-3.5 text-amber-600" /> Reserved
                </span>
              )}
              {slot.status === SlotStatus.OUT_OF_SERVICE && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-800">
                  <AlertOctagon className="h-3.5 w-3.5 text-slate-600" /> Out of Service
                </span>
              )}
            </div>
          </div>

          {/* Slot Type specification */}
          <div className="rounded-2xl border border-slate-100 bg-white p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Designated Bay Type</span>
              <span className="font-bold flex items-center gap-1">
                {slot.slotType === SlotType.ACCESSIBLE && (
                  <>
                    <Accessibility className="h-4 w-4 text-sky-600" /> Accessible (Permit Holders)
                  </>
                )}
                {slot.slotType === SlotType.EV && (
                  <>
                    <Zap className="h-4 w-4 text-emerald-600" /> EV Charging Station
                  </>
                )}
                {(!slot.slotType || slot.slotType === SlotType.STANDARD) && (
                  <span>Standard Vehicle Bay</span>
                )}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-2">
              <span className="text-slate-500 font-medium">Position in Row</span>
              <span className="font-bold text-slate-800">Stall #{slot.position}</span>
            </div>
          </div>

          {/* Occupied Vehicle Information */}
          {slot.status === SlotStatus.OCCUPIED && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-800">
                  Parked Vehicle Details
                </span>
                <Car className="h-4 w-4 text-rose-600" />
              </div>

              {slot.vehicle ? (
                <>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-600">License Plate</span>
                    <span className="font-mono text-base font-black text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-lg shadow-2xs">
                      {slot.vehicle.displayPlate}
                    </span>
                  </div>
                  {slot.vehicle.vehicleType && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Model / Spec</span>
                      <span className="font-semibold text-slate-800">
                        {slot.vehicle.vehicleType}
                      </span>
                    </div>
                  )}
                  {isAdmin && slot.vehicle.ownerReference && (
                    <div className="flex items-center justify-between text-xs border-t border-rose-200/60 pt-2">
                      <span className="text-slate-600">Owner Identity Ref</span>
                      <span className="font-mono text-slate-800 flex items-center gap-1 font-bold">
                        <UserCheck className="h-3 w-3 text-slate-500" />
                        {slot.vehicle.ownerReference}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-500 italic">
                  Vehicle registered via automated entrance checkpoint.
                </div>
              )}

              {slot.entryTime && (
                <div className="flex items-center justify-between text-xs border-t border-rose-200/60 pt-2">
                  <span className="text-slate-600 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" /> Checked In
                  </span>
                  <span className="font-bold text-slate-800">
                    {formattedCheckIn || "Today"}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Reserved Information */}
          {slot.status === SlotStatus.RESERVED && slot.reservedBy && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
              <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                Reservation Holding
              </span>
              <p className="text-xs text-amber-800">
                Holding Authority: <span className="font-bold">{slot.reservedBy}</span>
              </p>
            </div>
          )}

          {/* Internal Navigation Route Card */}
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-blue-600" /> Internal Lot Guidance
              </span>
              <span className="text-[10px] text-blue-600 font-semibold uppercase">
                Facility Nav
              </span>
            </div>
            <p className="font-mono text-xs text-blue-950 font-medium leading-relaxed bg-white/80 p-2 rounded-xl border border-blue-200">
              {navigationRouteText}
            </p>
            <p className="text-[11px] text-blue-800/80">
              Turn onto Lane {aisleLaneNumber}; stall {slot.slotNumber} is clearly marked with floor reflectors.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
          {/* Driver navigation action */}
          {slot.status === SlotStatus.AVAILABLE && onNavigateToSlot && (
            <Button
              type="button"
              onClick={() => onNavigateToSlot(slot)}
              className="w-full gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700"
            >
              <Navigation className="h-4 w-4" />
              Navigate to Bay #{slot.slotNumber}
            </Button>
          )}

          {/* Admin Operations */}
          {isAdmin && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={handleToggleOutOfService}
                className="gap-1.5 text-xs font-bold rounded-xl border-slate-300"
              >
                {slot.status === SlotStatus.OUT_OF_SERVICE ? (
                  <>
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                    Mark Available
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5 text-slate-500" />
                    Mark Out-of-Service
                  </>
                )}
              </Button>

              {slot.status === SlotStatus.OCCUPIED ? (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={submitting}
                  onClick={handleRelease}
                  className="gap-1.5 text-xs font-bold rounded-xl"
                >
                  <Car className="h-3.5 w-3.5" />
                  Release Vehicle
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  className="text-xs font-bold rounded-xl"
                >
                  Close
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
