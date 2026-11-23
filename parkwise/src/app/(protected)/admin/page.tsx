"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Car,
  CheckCircle2,
  AlertTriangle,
  Clock,
  IndianRupee,
  RefreshCw,
  Users,
  MapPin,
  FileWarning,
  ClipboardCheck,
  ScrollText,
  Calendar,
  Sparkles,
  ParkingSquare,
  Loader2,
  TrendingUp,
  BarChart2,
} from "lucide-react";
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, Select, Input } from "@/components/ui";
import { KPICard } from "@/components/analytics/kpi-card";
import {
  OccupancyTrendChart,
  ZoneOccupancyBarChart,
  PeakHoursChart,
  EntryExitTrendsChart,
  ViolationCategoryChart,
  FineComparisonChart,
} from "@/components/analytics/charts";
import { InsightsPanel } from "@/components/analytics/insights-panel";
import { ActivityTabs } from "@/components/analytics/activity-tabs";
import { DashboardAnalyticsResponse } from "@/lib/services/analytics.service";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // Filter States
  const [timeRange, setTimeRange] = useState<"today" | "7d" | "30d" | "custom">("7d");
  const [zoneId, setZoneId] = useState<string>("ALL");
  const [customFrom, setCustomFrom] = useState<string>("");
  const [customTo, setCustomTo] = useState<string>("");

  // Zones list for the filter selector
  const [zonesList, setZonesList] = useState<{ id: string; code: string; name: string }[]>([]);

  // Fetch zones list once
  useEffect(() => {
    async function loadZones() {
      try {
        const res = await fetch("/api/parking-zones");
        const json = await res.json();
        if (json.data) setZonesList(json.data);
      } catch (err) {
        console.error("Failed to load zones for filter", err);
      }
    }
    loadZones();
  }, []);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams();
      q.set("range", timeRange);
      if (zoneId && zoneId !== "ALL") q.set("zoneId", zoneId);
      if (timeRange === "custom" && customFrom && customTo) {
        q.set("from", customFrom);
        q.set("to", customTo);
      }

      const res = await fetch(`/api/admin/analytics?${q.toString()}`);
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Failed to load analytical dashboard");
        return;
      }

      if (json.data) {
        setData(json.data);
        setLastRefreshed(new Date());
      }
    } catch {
      setError("Network connection error. Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [timeRange, zoneId, customFrom, customTo]);

  useEffect(() => {
    let ignore = false;
    const q = new URLSearchParams();
    q.set("range", timeRange);
    if (zoneId && zoneId !== "ALL") q.set("zoneId", zoneId);
    if (timeRange === "custom" && customFrom && customTo) {
      q.set("from", customFrom);
      q.set("to", customTo);
    }

    fetch(`/api/admin/analytics?${q.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (!ignore) {
          if (json.data) {
            setData(json.data);
            setLastRefreshed(new Date());
          } else if (json.error) {
            setError(json.error);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setError("Network connection error. Unable to load analytics.");
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [timeRange, zoneId, customFrom, customTo]);

  // Auto-refresh analytics data periodically (10 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      fetchAnalytics();
    }, 10000);
    return () => clearInterval(timer);
  }, [fetchAnalytics]);

  const kpis = data?.kpis;
  const charts = data?.charts;
  const insights = data?.insights;
  const recentActivity = data?.recentActivity;

  // Sub-module shortcuts
  const moduleShortcuts = [
    { title: "Live Parking Map", href: "/admin/zones", icon: <MapPin className="h-4 w-4" />, count: "Interactive Bays" },
    { title: "Driver Portal", href: "/find-parking", icon: <Car className="h-4 w-4" />, count: "Live Wayfinding" },
    { title: "Users", href: "/admin/users", icon: <Users className="h-4 w-4" />, count: "Manage Staff" },
    { title: "Vehicles", href: "/admin/vehicles", icon: <Car className="h-4 w-4" />, count: "Permits" },
    { title: "Infraction Types", href: "/admin/violation-types", icon: <AlertTriangle className="h-4 w-4" />, count: "5 Rules" },
    { title: "Review Queue", href: "/review", icon: <ClipboardCheck className="h-4 w-4" />, count: `${kpis?.pendingViolations ?? 0} Pending` },
    { title: "Audit Trail", href: "/admin/audit", icon: <ScrollText className="h-4 w-4" />, count: "Append-Only" },
  ];

  return (
    <div className="space-y-7 pb-16 max-w-7xl mx-auto">
      {/* ── Top Header Banner ────────────────────────────────────────── */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 lg:p-8 text-white shadow-xl relative overflow-hidden border border-white/10">
        <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none text-9xl">
          🅿️
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-400 bg-indigo-500/20 px-2.5 py-0.5 rounded-full border border-indigo-400/30">
                Command Intelligence
              </span>
              <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Telemetry Active
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
              ParkWise Campus Parking Analytics
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Real-time monitoring of campus occupancy, field infractions, entry/exit flows, and revenue telemetry.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAnalytics}
              disabled={loading}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <div className="text-right hidden sm:block text-[11px] text-slate-400 font-mono">
              Last updated: {lastRefreshed.toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Quick Administrative Navigation ──────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {moduleShortcuts.map((mod) => (
          <Link key={mod.href} href={mod.href} className="group">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3 hover:border-blue-400 hover:shadow-md transition-all duration-200 flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-slate-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-slate-700 transition-colors shrink-0">
                {mod.icon}
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 block truncate">
                  {mod.title}
                </span>
                <span className="text-[10px] text-slate-400 block truncate">
                  {mod.count}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ── Filter Control Bar ───────────────────────────────────────── */}
      <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Time Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-2 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" /> Time Range:
              </span>
              {(
                [
                  { id: "today", label: "Today" },
                  { id: "7d", label: "Last 7 Days" },
                  { id: "30d", label: "Last 30 Days" },
                  { id: "custom", label: "Custom Range" },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setTimeRange(preset.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                    timeRange === preset.id
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Zone Selector and Custom Dates */}
            <div className="flex flex-wrap items-center gap-3">
              {timeRange === "custom" && (
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="h-9 text-xs w-36"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <Input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="h-9 text-xs w-36"
                  />
                  <Button size="sm" onClick={fetchAnalytics} className="h-9 text-xs">
                    Apply
                  </Button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> Zone:
                </span>
                <Select
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="h-9 text-xs w-52 rounded-xl"
                >
                  <option value="ALL">All Zones (Campus-Wide)</option>
                  {zonesList.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.code} — {z.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Error Banner if any ──────────────────────────────────────── */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* ── 9 Overview KPI Cards ─────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            Core Campus KPIs
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            {kpis?.totalSlots ?? 0} slots monitored
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Total Registered Vehicles */}
          <KPICard
            title="Total Registered Vehicles"
            value={kpis?.totalVehicles ?? 0}
            subtitle="Campus permit registry"
            icon={<Car className="h-5 w-5 text-blue-600" />}
            trend={{ value: "+4 this month", positive: true }}
            badge={{ label: "Active Registry", variant: "default" }}
            gradient="from-blue-50/50 to-white"
          />

          {/* 2. Total Parking Slots */}
          <KPICard
            title="Total Parking Slots"
            value={kpis?.totalSlots ?? 0}
            subtitle="Across enforced lots"
            icon={<ParkingSquare className="h-5 w-5 text-indigo-600" />}
            badge={{ label: "Enforced Bays", variant: "purple" }}
            gradient="from-indigo-50/50 to-white"
          />

          {/* 3. Currently Occupied Slots */}
          <KPICard
            title="Currently Occupied"
            value={kpis?.occupiedSlots ?? 0}
            subtitle={`${kpis?.availableSlots ?? 0} slots remaining`}
            icon={<Car className="h-5 w-5 text-purple-600" />}
            progress={{
              value: kpis?.occupancyRate ?? 0,
            }}
            badge={{
              label: (kpis?.occupancyRate ?? 0) >= 85 ? "Overcrowded" : "Active Load",
              variant: (kpis?.occupancyRate ?? 0) >= 85 ? "danger" : "default",
            }}
            gradient="from-purple-50/50 to-white"
          />

          {/* 4. Currently Available Slots */}
          <KPICard
            title="Available Parking Slots"
            value={kpis?.availableSlots ?? 0}
            subtitle="Open for incoming vehicles"
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            badge={{ label: "Open Now", variant: "success" }}
            gradient="from-emerald-50/50 to-white"
          />

          {/* 5. Occupancy Percentage */}
          <KPICard
            title="Parking Occupancy Rate"
            value={`${kpis?.occupancyRate ?? 0}%`}
            subtitle="Campus-wide saturation"
            icon={<TrendingUp className="h-5 w-5 text-amber-600" />}
            trend={{
              value: (kpis?.occupancyRate ?? 0) >= 80 ? "High demand" : "Normal traffic",
              positive: (kpis?.occupancyRate ?? 0) < 80,
            }}
            badge={{
              label:
                (kpis?.occupancyRate ?? 0) >= 85
                  ? "Alert: Critical"
                  : (kpis?.occupancyRate ?? 0) >= 65
                  ? "Moderate Load"
                  : "Optimal",
              variant:
                (kpis?.occupancyRate ?? 0) >= 85
                  ? "danger"
                  : (kpis?.occupancyRate ?? 0) >= 65
                  ? "warning"
                  : "success",
            }}
            gradient="from-amber-50/50 to-white"
          />

          {/* 6. Total Violations */}
          <KPICard
            title="Total Violations Logged"
            value={kpis?.totalViolations ?? 0}
            subtitle="In current time window"
            icon={<FileWarning className="h-5 w-5 text-rose-600" />}
            trend={{ value: "Officer reports", neutral: true }}
            badge={{ label: "Infractions", variant: "danger" }}
            gradient="from-rose-50/50 to-white"
          />

          {/* 7. Pending Violations */}
          <KPICard
            title="Pending Verification"
            value={kpis?.pendingViolations ?? 0}
            subtitle="Awaiting reviewer decision"
            icon={<Clock className="h-5 w-5 text-amber-500" />}
            badge={{ label: "Review Queue", variant: "warning" }}
            gradient="from-amber-50/40 to-white"
          />

          {/* 8. Total Fines Collected */}
          <KPICard
            title="Total Fines Collected"
            value={`₹${(kpis?.totalFinesCollected ?? 0).toLocaleString()}`}
            subtitle="Confirmed online settlements"
            icon={<IndianRupee className="h-5 w-5 text-emerald-600" />}
            trend={{ value: "Pilot simulations", positive: true }}
            badge={{ label: "Settled", variant: "success" }}
            gradient="from-emerald-50/50 to-white"
          />

          {/* 9. Pending Fine Amount */}
          <KPICard
            title="Pending Fine Liability"
            value={`₹${(kpis?.pendingFineAmount ?? 0).toLocaleString()}`}
            subtitle="Unsettled notice balance"
            icon={<IndianRupee className="h-5 w-5 text-red-500" />}
            badge={{ label: "Outstanding", variant: "danger" }}
            gradient="from-red-50/40 to-white"
          />
        </div>
      </div>

      {/* ── Analytical Visualizations Section (6 Charts) ─────────────── */}
      <div className="space-y-6">
        <div className="px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <BarChart2 className="h-4 w-4 text-blue-600" />
            Analytical Visualizations
          </h2>
        </div>

        {/* Chart Row 1: Occupancy Trends & Zone-wise Comparison */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Chart 1: Occupancy Trends */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                Parking Occupancy Trends Over Time
              </CardTitle>
              <CardDescription className="text-xs">
                Temporal occupancy variation across the selected window ({timeRange.toUpperCase()})
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <OccupancyTrendChart data={charts?.occupancyTrends ?? []} />
              )}
            </CardContent>
          </Card>

          {/* Chart 2: Zone-Wise Comparison */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-600" />
                Zone-Wise Parking Occupancy Comparison
              </CardTitle>
              <CardDescription className="text-xs">
                Capacity utilization comparison with 85% overcrowding threshold
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <ZoneOccupancyBarChart data={charts?.zoneOccupancy ?? []} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chart Row 2: Peak Parking Hours & Entry/Exit Inflow/Outflow */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Chart 3: Peak Parking Hours */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-600" />
                Peak Parking Hours Distribution
              </CardTitle>
              <CardDescription className="text-xs">
                Hourly congestion telemetry across 24-hour campus cycle
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <PeakHoursChart data={charts?.peakHours ?? []} />
              )}
            </CardContent>
          </Card>

          {/* Chart 4: Vehicle Entry and Exit Trends */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Car className="h-5 w-5 text-purple-600" />
                Vehicle Entry & Exit Telemetry
              </CardTitle>
              <CardDescription className="text-xs">
                Comparative inflow (entries) versus outflow (exits)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <EntryExitTrendsChart data={charts?.entryExitTrends ?? []} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chart Row 3: Violation Trends & Fine Collection vs Pending */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Chart 5: Violation Trends by Category */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileWarning className="h-5 w-5 text-rose-600" />
                Violation Trends by Category
              </CardTitle>
              <CardDescription className="text-xs">
                Infraction type distribution, severity classifications, and penalties
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <ViolationCategoryChart data={charts?.violationsByCategory ?? []} />
              )}
            </CardContent>
          </Card>

          {/* Chart 6: Fine Collection vs Pending */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <IndianRupee className="h-5 w-5 text-emerald-600" />
                Fine Collection vs Pending Liabilities
              </CardTitle>
              <CardDescription className="text-xs">
                Comparative monetary reconciliation in Indian Rupees (₹)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : (
                <FineComparisonChart
                  data={
                    charts?.fineComparison ?? {
                      collected: 0,
                      pending: 0,
                      waived: 0,
                      total: 0,
                    }
                  }
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Advanced Insights & Alerts Section ───────────────────────── */}
      {insights && (
        <div className="space-y-3">
          <div className="px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Advanced Operational Insights
            </h2>
          </div>
          <InsightsPanel insights={insights} />
        </div>
      )}

      {/* ── Recent Activity Feeds (4 Tabs) ───────────────────────────── */}
      {recentActivity && (
        <div className="space-y-3">
          <div className="px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-600" />
              Audit & Activity Feeds
            </h2>
          </div>
          <ActivityTabs data={recentActivity} />
        </div>
      )}
    </div>
  );
}
