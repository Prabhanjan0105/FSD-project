"use client";

import React, { useState } from "react";
import {
  Clock,
  ArrowRightLeft,
  PieChart as PieIcon,
  Info,
} from "lucide-react";
import {
  OccupancyTrendPoint,
  ZoneOccupancyStat,
  PeakHourStat,
  EntryExitTrendPoint,
  ViolationCategoryStat,
  FineComparisonStat,
} from "@/lib/services/analytics.service";

// ── 1. Occupancy Trends Over Time ──────────────────────────────────────────
export function OccupancyTrendChart({ data }: { data: OccupancyTrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <Info className="h-8 w-8 mb-2 stroke-1" />
        <p className="text-sm">No occupancy data available for this range</p>
      </div>
    );
  }

  const svgWidth = 600;
  const svgHeight = 220;
  const padding = { top: 20, right: 25, bottom: 35, left: 45 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  const maxVal = 100;
  const minVal = 0;

  const points = data.map((d, i) => {
    const x =
      data.length > 1
        ? padding.left + (i / (data.length - 1)) * graphWidth
        : padding.left + graphWidth / 2;
    const y = padding.top + graphHeight - ((d.occupancyRate - minVal) / (maxVal - minVal)) * graphHeight;
    return { x, y, ...d };
  });

  const linePath = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, "");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padding.top + graphHeight} L ${points[0].x} ${
          padding.top + graphHeight
        } Z`
      : "";

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block" />
          Campus Occupancy Rate (%)
        </span>
        <span className="text-[11px] text-slate-400 font-medium">Hover for point breakdown</span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-56 select-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="occupancyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padding.top + graphHeight - (tick / 100) * graphHeight;
            return (
              <g key={tick}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={svgWidth - padding.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 0 ? "0" : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94a3b8"
                  className="font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Overcrowded 85% Warning Guide */}
          <line
            x1={padding.left}
            y1={padding.top + graphHeight - (85 / 100) * graphHeight}
            x2={svgWidth - padding.right}
            y2={padding.top + graphHeight - (85 / 100) * graphHeight}
            stroke="#ef4444"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={svgWidth - padding.right}
            y={padding.top + graphHeight - (85 / 100) * graphHeight - 4}
            textAnchor="end"
            fontSize="9"
            fill="#ef4444"
            className="font-medium"
          >
            Critical 85% Threshold
          </text>

          {/* Area & Line */}
          <path d={areaPath} fill="url(#occupancyGradient)" />
          <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />

          {/* Points & Hover Target */}
          {points.map((pt, i) => (
            <g key={i}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === i ? 6 : 3.5}
                fill={hoveredIdx === i ? "#1d4ed8" : "#ffffff"}
                stroke="#2563eb"
                strokeWidth={hoveredIdx === i ? "2.5" : "2"}
                className="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              {/* Invisible larger target for easy hover */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="16"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              {/* X Axis Labels */}
              {(i % Math.ceil(points.length / 7) === 0 || i === points.length - 1) && (
                <text
                  x={pt.x}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                  className="font-medium"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      {/* Point Tooltip */}
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="absolute top-2 right-4 bg-slate-900/95 text-white rounded-xl px-3 py-2 text-xs shadow-xl backdrop-blur-xs border border-slate-700 pointer-events-none transition-all">
          <p className="font-semibold text-blue-300">{points[hoveredIdx].label}</p>
          <div className="mt-1 flex items-center justify-between gap-4">
            <span className="text-slate-400">Occupancy:</span>
            <span className="font-bold font-mono text-emerald-400">
              {points[hoveredIdx].occupancyRate}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[11px] text-slate-300">
            <span>Vehicles Parked:</span>
            <span className="font-mono">
              {points[hoveredIdx].occupied} / {points[hoveredIdx].total} slots
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 2. Zone-Wise Parking Occupancy Comparison ──────────────────────────────
export function ZoneOccupancyBarChart({ data }: { data: ZoneOccupancyStat[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <Info className="h-8 w-8 mb-2 stroke-1" />
        <p className="text-sm">No zone data configured</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 inline-block" />
            Occupied Slots
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 inline-block" />
            Total Capacity
          </span>
        </div>
        <span className="text-[11px] text-red-600 font-medium">85%+ Overcrowded</span>
      </div>

      <div className="space-y-3.5">
        {data.map((zone) => {
          const isOvercrowded = zone.occupancyRate >= 85;
          const isBusy = zone.occupancyRate >= 65 && !isOvercrowded;

          return (
            <div key={zone.zoneId} className="group p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 transition-all">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-8 rounded-md bg-slate-900 text-white font-mono font-bold text-xs flex items-center justify-center shadow-xs">
                    {zone.zoneCode}
                  </span>
                  <div>
                    <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {zone.zoneName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-600">
                    <strong>{zone.occupiedSlots}</strong> / {zone.totalSlots} slots
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      isOvercrowded
                        ? "bg-red-50 text-red-700 border-red-200"
                        : isBusy
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {zone.occupancyRate}%
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isOvercrowded
                      ? "bg-gradient-to-r from-red-500 to-rose-600"
                      : isBusy
                      ? "bg-gradient-to-r from-amber-500 to-amber-600"
                      : "bg-gradient-to-r from-blue-500 to-blue-600"
                  }`}
                  style={{ width: `${Math.min(100, zone.occupancyRate)}%` }}
                />
                {/* 85% guideline marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-400 z-10 opacity-70"
                  style={{ left: "85%" }}
                  title="Overcrowding threshold"
                />
              </div>

              <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400">
                <span>Available: {zone.availableSlots} bays</span>
                <span>Status: {zone.status}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── 3. Peak Parking Hours ──────────────────────────────────────────────────
export function PeakHoursChart({ data }: { data: PeakHourStat[] }) {
  const [hoveredHour, setHoveredHour] = useState<PeakHourStat | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <Clock className="h-8 w-8 mb-2 stroke-1" />
        <p className="text-sm">No hourly breakdown available</p>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.occupancyRate), 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Campus Parking Load by Hour of Day</span>
        <span className="text-[11px] text-blue-600 font-medium">10 AM – 1 PM Peak Hours</span>
      </div>

      <div className="grid grid-cols-16 gap-1 items-end h-44 pt-6 pb-2 px-1 border-b border-slate-200">
        {data.map((h) => {
          const heightPercent = (h.occupancyRate / maxVal) * 100;
          const isPeak = h.occupancyRate >= 75;

          return (
            <div
              key={h.hour}
              className="flex flex-col items-center group relative cursor-pointer h-full justify-end"
              onMouseEnter={() => setHoveredHour(h)}
              onMouseLeave={() => setHoveredHour(null)}
            >
              <div
                className={`w-full rounded-t-md transition-all duration-300 ${
                  isPeak
                    ? "bg-gradient-to-t from-blue-700 to-indigo-500 group-hover:from-blue-600 group-hover:to-indigo-400"
                    : "bg-slate-200 group-hover:bg-blue-300"
                }`}
                style={{ height: `${heightPercent}%` }}
              />
              <span className="text-[9px] text-slate-400 mt-1.5 font-mono truncate w-full text-center">
                {h.hour % 2 === 0 ? h.label.replace(" ", "") : ""}
              </span>
            </div>
          );
        })}
      </div>

      {/* Hourly tooltip footer */}
      {hoveredHour ? (
        <div className="rounded-xl bg-slate-900 text-white p-2.5 text-xs flex items-center justify-between">
          <span className="font-semibold text-blue-300">{hoveredHour.label} Window</span>
          <div className="flex items-center gap-4 text-slate-300">
            <span>
              Occupancy: <strong className="text-white font-mono">{hoveredHour.occupancyRate}%</strong>
            </span>
            <span>
              Inflow: <strong className="text-emerald-400 font-mono">+{hoveredHour.entries}</strong>
            </span>
            <span>
              Outflow: <strong className="text-purple-400 font-mono">-{hoveredHour.exits}</strong>
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>06:00 AM (Gates open)</span>
          <span>12:00 PM (Midday peak)</span>
          <span>09:00 PM (Night close)</span>
        </div>
      )}
    </div>
  );
}

// ── 4. Vehicle Entry and Exit Trends ───────────────────────────────────────
export function EntryExitTrendsChart({ data }: { data: EntryExitTrendPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <ArrowRightLeft className="h-8 w-8 mb-2 stroke-1" />
        <p className="text-sm">No vehicle movement records found</p>
      </div>
    );
  }

  const maxVal = Math.max(...data.flatMap((d) => [d.entries, d.exits]), 10) * 1.15;
  const svgWidth = 560;
  const svgHeight = 200;
  const padding = { top: 15, right: 20, bottom: 30, left: 35 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  const entryPts = data.map((d, i) => ({
    x: padding.left + (i / Math.max(1, data.length - 1)) * graphWidth,
    y: padding.top + graphHeight - (d.entries / maxVal) * graphHeight,
    val: d.entries,
    label: d.label,
  }));

  const exitPts = data.map((d, i) => ({
    x: padding.left + (i / Math.max(1, data.length - 1)) * graphWidth,
    y: padding.top + graphHeight - (d.exits / maxVal) * graphHeight,
    val: d.exits,
    label: d.label,
  }));

  const entryPath = entryPts.reduce(
    (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ""
  );

  const exitPath = exitPts.reduce(
    (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ""
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium text-emerald-600">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" />
            Vehicle Entries
          </span>
          <span className="flex items-center gap-1.5 font-medium text-purple-600">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-500 inline-block" />
            Vehicle Exits
          </span>
        </div>
        <span className="text-[11px] text-slate-400">Campus Inflow vs Outflow</span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-52 select-none"
          preserveAspectRatio="none"
        >
          {/* Horizontal Grid */}
          {[0, 0.33, 0.66, 1].map((ratio, i) => {
            const y = padding.top + graphHeight - ratio * graphHeight;
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={svgWidth - padding.right}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#94a3b8"
                  className="font-mono"
                >
                  {Math.round(ratio * maxVal)}
                </text>
              </g>
            );
          })}

          {/* Paths */}
          <path d={entryPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
          <path d={exitPath} fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" />

          {/* Points */}
          {entryPts.map((pt, i) => (
            <circle key={`en-${i}`} cx={pt.x} cy={pt.y} r="3" fill="#10b981" />
          ))}
          {exitPts.map((pt, i) => (
            <circle key={`ex-${i}`} cx={pt.x} cy={pt.y} r="3" fill="#8b5cf6" />
          ))}

          {/* X Labels */}
          {entryPts.map((pt, i) => (
            <text
              key={`lbl-${i}`}
              x={pt.x}
              y={svgHeight - 8}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
              className="font-medium"
            >
              {pt.label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

// ── 5. Violation Trends by Category ────────────────────────────────────────
export function ViolationCategoryChart({ data }: { data: ViolationCategoryStat[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <PieIcon className="h-8 w-8 mb-2 stroke-1" />
        <p className="text-sm">No infractions logged</p>
      </div>
    );
  }

  const totalCount = data.reduce((sum, d) => sum + d.count, 0);

  const colors = [
    { bg: "bg-red-500", text: "text-red-700", border: "border-red-200" },
    { bg: "bg-blue-500", text: "text-blue-700", border: "border-blue-200" },
    { bg: "bg-amber-500", text: "text-amber-700", border: "border-amber-200" },
    { bg: "bg-purple-500", text: "text-purple-700", border: "border-purple-200" },
    { bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-200" },
  ];

  return (
    <div className="space-y-4">
      {/* Top summary meter */}
      <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 shadow-inner">
        {data.map((cat, i) => {
          const widthPct = totalCount > 0 ? (cat.count / totalCount) * 100 : 0;
          if (widthPct === 0) return null;
          return (
            <div
              key={cat.typeId}
              className={`${colors[i % colors.length].bg} transition-all duration-500`}
              style={{ width: `${widthPct}%` }}
              title={`${cat.name}: ${cat.count} (${Math.round(widthPct)}%)`}
            />
          );
        })}
      </div>

      {/* List breakdown */}
      <div className="divide-y divide-slate-100">
        {data.map((cat, i) => {
          const color = colors[i % colors.length];
          return (
            <div
              key={cat.typeId}
              className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/60 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${color.bg}`} />
                <div>
                  <span className="font-semibold text-slate-800">{cat.name}</span>
                  <span className="text-[10px] text-slate-400 block font-mono">{cat.code}</span>
                </div>
              </div>

              <div className="flex items-center gap-4 text-right">
                <div>
                  <span className="font-bold text-slate-900 block font-mono">{cat.count} cases</span>
                  <span className="text-[10px] text-slate-400">₹{cat.totalFines.toLocaleString()} fine</span>
                </div>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {cat.percentage}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── 6. Fine Collection versus Pending Fines ────────────────────────────────
export function FineComparisonChart({ data }: { data: FineComparisonStat }) {
  const total = data.total > 0 ? data.total : 1;
  const collectedPct = Math.round((data.collected / total) * 100);
  const pendingPct = Math.round((data.pending / total) * 100);
  const waivedPct = Math.round((data.waived / total) * 100);

  return (
    <div className="space-y-5">
      {/* Visual Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-slate-500 font-medium">
          <span>Settlement Progress</span>
          <span>{collectedPct}% Collected</span>
        </div>
        <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100 shadow-inner">
          <div
            className="bg-emerald-500 transition-all duration-700"
            style={{ width: `${collectedPct}%` }}
            title={`Collected: ₹${data.collected}`}
          />
          <div
            className="bg-amber-500 transition-all duration-700"
            style={{ width: `${pendingPct}%` }}
            title={`Pending: ₹${data.pending}`}
          />
          <div
            className="bg-slate-300 transition-all duration-700"
            style={{ width: `${waivedPct}%` }}
            title={`Waived: ₹${data.waived}`}
          />
        </div>
      </div>

      {/* Cards 3-way breakdown */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
          <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
            Collected
          </span>
          <span className="text-lg font-extrabold text-emerald-700 font-mono mt-0.5 block">
            ₹{data.collected.toLocaleString()}
          </span>
          <span className="text-[10px] text-emerald-600 font-medium">{collectedPct}% settled</span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
          <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block">
            Pending
          </span>
          <span className="text-lg font-extrabold text-amber-700 font-mono mt-0.5 block">
            ₹{data.pending.toLocaleString()}
          </span>
          <span className="text-[10px] text-amber-600 font-medium">{pendingPct}% due</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
          <span className="text-[10px] uppercase font-bold text-slate-600 tracking-wider block">
            Waived
          </span>
          <span className="text-lg font-extrabold text-slate-700 font-mono mt-0.5 block">
            ₹{data.waived.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">Due-process appeals</span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <p>
          During the Warning-Only Pilot, fine amounts serve as simulated liabilities. Formal fee collection
          initiates upon university board approval.
        </p>
      </div>
    </div>
  );
}
