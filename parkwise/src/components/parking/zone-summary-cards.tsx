"use client";

import { ZoneAvailability } from "@/lib/services/slots.service";

interface ZoneSummaryCardsProps {
  zones: ZoneAvailability[];
  selectedZone: string | null;
  onSelectZone: (zoneId: string | null) => void;
  showFacilityOverview?: boolean;
}

function getOccupancyColor(pct: number): string {
  if (pct >= 90) return "text-rose-600";
  if (pct >= 70) return "text-amber-600";
  return "text-emerald-600";
}

function getOccupancyBg(pct: number): string {
  if (pct >= 90) return "from-rose-50 to-rose-100/60 border-rose-300";
  if (pct >= 70) return "from-amber-50 to-amber-100/60 border-amber-300";
  return "from-emerald-50 to-emerald-100/60 border-emerald-300";
}

function getBarColor(pct: number): string {
  if (pct >= 90) return "bg-rose-500";
  if (pct >= 70) return "bg-amber-500";
  return "bg-emerald-500";
}

function getStatusBadge(status: "AVAILABLE" | "LIMITED" | "FULL" | undefined, pct: number) {
  if (status === "FULL" || pct >= 95) {
    return <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-black text-rose-700">FULL</span>;
  }
  if (status === "LIMITED" || pct >= 75) {
    return <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-black text-amber-700">LIMITED</span>;
  }
  return <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-700">AVAILABLE</span>;
}

export function ZoneSummaryCards({
  zones,
  selectedZone,
  onSelectZone,
  showFacilityOverview = true,
}: ZoneSummaryCardsProps) {
  const totals = zones.reduce(
    (acc, z) => ({
      total: acc.total + z.total,
      available: acc.available + z.available,
      occupied: acc.occupied + z.occupied,
      reserved: acc.reserved + z.reserved,
      outOfService: acc.outOfService + z.outOfService,
      accessibleAvailable: acc.accessibleAvailable + (z.accessibleAvailable || 0),
      evAvailable: acc.evAvailable + (z.evAvailable || 0),
    }),
    {
      total: 0,
      available: 0,
      occupied: 0,
      reserved: 0,
      outOfService: 0,
      accessibleAvailable: 0,
      evAvailable: 0,
    },
  );
  const totalPct =
    totals.total > 0
      ? Math.round((totals.occupied / totals.total) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* Campus-wide summary */}
      {showFacilityOverview && (
        <button
          type="button"
          onClick={() => onSelectZone(null)}
          className={`w-full rounded-2xl border-2 bg-gradient-to-br p-4 text-left transition-all hover:shadow-md cursor-pointer ${
            selectedZone === null
              ? "border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-100/50 shadow-md ring-2 ring-blue-200"
              : "border-slate-200 bg-gradient-to-br from-white to-slate-50"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🏫</span>
                <h3 className="text-sm font-bold text-slate-800">
                  All Campus Zones
                </h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  {zones.length} Zones
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium">
                <span>🅿️ {totals.total} Total</span>
                <span className="text-emerald-700 font-bold">✅ {totals.available} Available</span>
                <span className="text-rose-700">🚗 {totals.occupied} Occupied</span>
                {totals.accessibleAvailable > 0 && (
                  <span className="text-sky-700">♿ {totals.accessibleAvailable} Accessible</span>
                )}
                {totals.evAvailable > 0 && (
                  <span className="text-emerald-700">⚡ {totals.evAvailable} EV</span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className={`text-2xl font-black ${getOccupancyColor(totalPct)}`}>
                {totalPct}%
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Occupied
              </div>
            </div>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${getBarColor(totalPct)}`}
              style={{ width: `${totalPct}%` }}
            />
          </div>
        </button>
      )}

      {/* Per-zone cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {zones.map((z) => (
          <button
            key={z.zoneId}
            type="button"
            onClick={() =>
              onSelectZone(selectedZone === z.zoneId ? null : z.zoneId)
            }
            className={`group rounded-2xl border-2 bg-gradient-to-br p-3.5 text-left transition-all hover:shadow-md cursor-pointer ${
              selectedZone === z.zoneId
                ? `${getOccupancyBg(z.occupancyPercent)} shadow-md ring-2 ring-blue-300`
                : "border-slate-200 from-white to-slate-50 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-mono font-bold text-white shadow-2xs">
                {z.zoneCode}
              </span>
              <div className="flex items-center gap-1.5">
                {getStatusBadge(z.status, z.occupancyPercent)}
                <span
                  className={`text-base font-black ${getOccupancyColor(z.occupancyPercent)}`}
                >
                  {z.occupancyPercent}%
                </span>
              </div>
            </div>

            <div className="mt-1.5 truncate text-xs font-bold text-slate-800">
              {z.zoneName}
            </div>

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getBarColor(z.occupancyPercent)}`}
                style={{ width: `${z.occupancyPercent}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span className="text-emerald-700 font-bold">
                {z.available} free
              </span>
              <span>{z.total} slots</span>
            </div>

            {((z.accessibleAvailable || 0) > 0 || (z.evAvailable || 0) > 0) && (
              <div className="mt-1.5 flex items-center gap-2 border-t border-slate-200/60 pt-1 text-[10px] text-slate-500 font-medium">
                {(z.accessibleAvailable || 0) > 0 && (
                  <span className="text-sky-700">♿ {z.accessibleAvailable}</span>
                )}
                {(z.evAvailable || 0) > 0 && (
                  <span className="text-emerald-700">⚡ {z.evAvailable}</span>
                )}
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
