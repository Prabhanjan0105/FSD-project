"use client";

import { ZoneAvailability } from "@/lib/services/slots.service";

interface ZoneSummaryCardsProps {
  zones: ZoneAvailability[];
  selectedZone: string | null;
  onSelectZone: (zoneId: string | null) => void;
}

function getOccupancyColor(pct: number): string {
  if (pct >= 90) return "text-red-600";
  if (pct >= 70) return "text-amber-600";
  return "text-emerald-600";
}

function getOccupancyBg(pct: number): string {
  if (pct >= 90) return "from-red-50 to-red-100/50 border-red-200";
  if (pct >= 70) return "from-amber-50 to-amber-100/50 border-amber-200";
  return "from-emerald-50 to-emerald-100/50 border-emerald-200";
}

function getBarColor(pct: number): string {
  if (pct >= 90) return "bg-red-500";
  if (pct >= 70) return "bg-amber-500";
  return "bg-emerald-500";
}

export function ZoneSummaryCards({
  zones,
  selectedZone,
  onSelectZone,
}: ZoneSummaryCardsProps) {
  const totals = zones.reduce(
    (acc, z) => ({
      total: acc.total + z.total,
      available: acc.available + z.available,
      occupied: acc.occupied + z.occupied,
      reserved: acc.reserved + z.reserved,
      outOfService: acc.outOfService + z.outOfService,
    }),
    { total: 0, available: 0, occupied: 0, reserved: 0, outOfService: 0 },
  );
  const totalPct =
    totals.total > 0
      ? Math.round((totals.occupied / totals.total) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* Campus-wide summary */}
      <button
        onClick={() => onSelectZone(null)}
        className={`w-full rounded-xl border-2 bg-gradient-to-br p-4 text-left transition-all hover:shadow-md ${
          selectedZone === null
            ? "border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-100/50 shadow-md ring-2 ring-blue-200"
            : "border-slate-200 bg-gradient-to-br from-white to-slate-50"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg">🏫</span>
              <h3 className="text-sm font-bold text-slate-800">
                All Campus Zones
              </h3>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
              <span>🅿️ {totals.total} total</span>
              <span>✅ {totals.available} free</span>
              <span>🚗 {totals.occupied} occupied</span>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-black ${getOccupancyColor(totalPct)}`}>
              {totalPct}%
            </div>
            <div className="text-[10px] font-medium uppercase text-slate-400">
              Occupied
            </div>
          </div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all ${getBarColor(totalPct)}`}
            style={{ width: `${totalPct}%` }}
          />
        </div>
      </button>

      {/* Per-zone cards */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {zones.map((z) => (
          <button
            key={z.zoneId}
            onClick={() =>
              onSelectZone(selectedZone === z.zoneId ? null : z.zoneId)
            }
            className={`group rounded-xl border-2 bg-gradient-to-br p-3 text-left transition-all hover:shadow-md ${
              selectedZone === z.zoneId
                ? `${getOccupancyBg(z.occupancyPercent)} shadow-md ring-2 ring-blue-200`
                : "border-slate-200 from-white to-slate-50 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {z.zoneCode}
              </span>
              <span
                className={`text-lg font-black ${getOccupancyColor(z.occupancyPercent)}`}
              >
                {z.occupancyPercent}%
              </span>
            </div>
            <div className="mt-1 truncate text-xs font-semibold text-slate-700">
              {z.zoneName}
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${getBarColor(z.occupancyPercent)}`}
                style={{ width: `${z.occupancyPercent}%` }}
              />
            </div>
            <div className="mt-1.5 flex gap-2 text-[10px] text-slate-500">
              <span className="text-emerald-600">●{z.available}</span>
              <span className="text-red-500">●{z.occupied}</span>
              {z.reserved > 0 && (
                <span className="text-amber-500">●{z.reserved}</span>
              )}
              {z.outOfService > 0 && (
                <span className="text-gray-400">●{z.outOfService}</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
