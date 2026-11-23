"use client";

import { CampusOccupancyCounters } from "@/lib/services/slots.service";
import { CheckCircle2, Car, Shield, AlertOctagon, Percent, Compass } from "lucide-react";

interface LiveOccupancyKPIsProps {
  counters: CampusOccupancyCounters | null;
  loading?: boolean;
}

export function LiveOccupancyKPIs({ counters, loading }: LiveOccupancyKPIsProps) {
  if (loading && !counters) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white/60 p-4"
          />
        ))}
      </div>
    );
  }

  const {
    total = 0,
    available = 0,
    occupied = 0,
    reserved = 0,
    outOfService = 0,
    occupancyPercent = 0,
    accessibleAvailable = 0,
    evAvailable = 0,
  } = counters || {};

  const kpis = [
    {
      title: "Total Spaces",
      value: total,
      sub: "Across all zones",
      icon: <Compass className="h-5 w-5 text-blue-600" />,
      bg: "bg-blue-50/80 border-blue-200",
      textColor: "text-blue-900",
      valueColor: "text-blue-700",
      badge: "Campus-wide",
    },
    {
      title: "Available",
      value: available,
      sub: `${accessibleAvailable} ♿ • ${evAvailable} ⚡`,
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      bg: "bg-emerald-50/80 border-emerald-200",
      textColor: "text-emerald-900",
      valueColor: "text-emerald-700",
      badge: "Ready to park",
    },
    {
      title: "Occupied",
      value: occupied,
      sub: `${occupancyPercent}% fill rate`,
      icon: <Car className="h-5 w-5 text-rose-600" />,
      bg: "bg-rose-50/80 border-rose-200",
      textColor: "text-rose-900",
      valueColor: "text-rose-700",
      badge: "In use",
    },
    {
      title: "Reserved",
      value: reserved,
      sub: "Staff & VIP passes",
      icon: <Shield className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50/80 border-amber-200",
      textColor: "text-amber-900",
      valueColor: "text-amber-700",
      badge: "Permit held",
    },
    {
      title: "Out of Service",
      value: outOfService,
      sub: "Maintenance / Closed",
      icon: <AlertOctagon className="h-5 w-5 text-slate-500" />,
      bg: "bg-slate-50/80 border-slate-200",
      textColor: "text-slate-800",
      valueColor: "text-slate-700",
      badge: "Unavailable",
    },
    {
      title: "Occupancy Rate",
      value: `${occupancyPercent}%`,
      sub:
        occupancyPercent >= 90
          ? "Critical congestion"
          : occupancyPercent >= 70
          ? "Moderate traffic"
          : "Good availability",
      icon: <Percent className="h-5 w-5 text-indigo-600" />,
      bg: "bg-indigo-50/80 border-indigo-200",
      textColor: "text-indigo-900",
      valueColor:
        occupancyPercent >= 90
          ? "text-rose-600"
          : occupancyPercent >= 70
          ? "text-amber-600"
          : "text-emerald-600",
      badge: "Live meter",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {kpis.map((kpi) => (
        <div
          key={kpi.title}
          className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm backdrop-blur-sm transition-all hover:shadow-md ${kpi.bg}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {kpi.title}
            </span>
            <div className="rounded-xl bg-white/80 p-1.5 shadow-2xs">
              {kpi.icon}
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className={`text-2xl font-black tracking-tight ${kpi.valueColor}`}>
              {kpi.value}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span className="truncate">{kpi.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
