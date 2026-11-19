"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui";
import {
  AlertTriangle,
  Flame,
  CheckCircle2,
  Clock,
  TrendingUp,
  ShieldAlert,
  Info,
} from "lucide-react";
import { AdvancedInsights } from "@/lib/services/analytics.service";

interface InsightsPanelProps {
  insights: AdvancedInsights;
}

export function InsightsPanel({ insights }: InsightsPanelProps) {
  const { mostOccupiedZone, leastOccupiedZone, busiestHours, overcrowdedZones, demandPatterns, recentAlerts } =
    insights;

  return (
    <div className="space-y-6">
      {/* 4 Summary Highlight Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Most Occupied Zone */}
        <div className="rounded-2xl border border-red-200/80 bg-gradient-to-br from-red-50/70 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-red-700 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-red-600" />
              Highest Occupancy
            </span>
            <span className="font-mono bg-red-100 text-red-800 px-1.5 py-0.5 rounded text-[10px]">
              {mostOccupiedZone?.code ?? "N/A"}
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900">
            {mostOccupiedZone?.name ?? "No Zone Data"}
          </div>
          <p className="text-xs text-red-600 font-medium mt-1">
            {mostOccupiedZone ? `${mostOccupiedZone.rate}% of slots occupied` : "Calculating..."}
          </p>
        </div>

        {/* Least Occupied Zone */}
        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Best Availability
            </span>
            <span className="font-mono bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px]">
              {leastOccupiedZone?.code ?? "N/A"}
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900">
            {leastOccupiedZone?.name ?? "No Zone Data"}
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            {leastOccupiedZone ? `${leastOccupiedZone.rate}% load • Ample spaces` : "Calculating..."}
          </p>
        </div>

        {/* Busiest Parking Hours */}
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-700 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-600" />
              Busiest Hours
            </span>
            <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded text-[10px] font-medium">
              Peak Window
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900">{busiestHours}</div>
          <p className="text-xs text-blue-600 font-medium mt-1">
            Highest arrival velocity & lot turnover
          </p>
        </div>

        {/* Overcrowding Alert Count */}
        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Overcrowding Alerts
            </span>
            <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[10px] font-bold">
              {overcrowdedZones.length} Zones
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900">
            {overcrowdedZones.length > 0 ? `${overcrowdedZones.length} Lot(s) ≥ 85%` : "All Lots Clear"}
          </div>
          <p className="text-xs text-amber-600 font-medium mt-1">
            {overcrowdedZones.length > 0
              ? `Action required: ${overcrowdedZones.map((z) => z.code).join(", ")}`
              : "No current overflow conditions"}
          </p>
        </div>
      </div>

      {/* Demand Patterns & Alerts Dual Card */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Demand Patterns */}
        <Card className="border border-slate-200/80 shadow-sm rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              Campus Parking Demand Patterns
            </CardTitle>
            <CardDescription className="text-xs">
              Automated behavioral insights derived from movement telemetry
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {demandPatterns.map((pattern, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-xl bg-slate-50/70 p-3 text-xs text-slate-700 border border-slate-100"
                >
                  <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-[11px]">
                    {idx + 1}
                  </span>
                  <p className="leading-relaxed">{pattern}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Unusual Activity & System Alerts */}
        <Card className="border border-slate-200/80 shadow-sm rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Unusual Activity & Field Alerts
            </CardTitle>
            <CardDescription className="text-xs">
              Critical conditions requiring enforcement officer attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentAlerts.map((alert) => {
                const borderClass =
                  alert.level === "CRITICAL"
                    ? "border-red-200 bg-red-50/60 text-red-900"
                    : alert.level === "WARNING"
                    ? "border-amber-200 bg-amber-50/60 text-amber-900"
                    : "border-blue-200 bg-blue-50/60 text-blue-900";

                return (
                  <div key={alert.id} className={`rounded-xl border p-3 ${borderClass}`}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="flex items-center gap-1.5">
                        {alert.level === "CRITICAL" ? (
                          <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                        ) : alert.level === "WARNING" ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <Info className="h-3.5 w-3.5 text-blue-600" />
                        )}
                        {alert.title}
                      </span>
                      <span className="text-[10px] text-slate-500 font-normal">{alert.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1">{alert.description}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
