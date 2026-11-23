"use client";

import { ConnectionStatus } from "@/lib/hooks/use-live-parking";
import { RefreshCw, Wifi, WifiOff, AlertTriangle } from "lucide-react";

interface LiveStatusBadgeProps {
  connectionStatus: ConnectionStatus;
  lastUpdated: Date | null;
  secondsSinceUpdate: number;
  onRefresh?: () => void;
  className?: string;
}

export function LiveStatusBadge({
  connectionStatus,
  lastUpdated,
  secondsSinceUpdate,
  onRefresh,
  className = "",
}: LiveStatusBadgeProps) {
  let statusBadge = (
    <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      <Wifi className="h-3 w-3 text-emerald-600" />
      <span>Live SSE</span>
    </div>
  );

  if (connectionStatus === "polling") {
    statusBadge = (
      <div className="flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-2.5 py-1 text-xs font-medium text-blue-700 shadow-sm">
        <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
        <span>Live (5s poll)</span>
      </div>
    );
  } else if (connectionStatus === "stale") {
    statusBadge = (
      <div className="flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-sm">
        <AlertTriangle className="h-3 w-3 text-amber-600" />
        <span>Stale Data ({secondsSinceUpdate}s)</span>
      </div>
    );
  } else if (connectionStatus === "reconnecting") {
    statusBadge = (
      <div className="flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm">
        <RefreshCw className="h-3 w-3 text-slate-500 animate-spin" />
        <span>Reconnecting...</span>
      </div>
    );
  } else if (connectionStatus === "offline") {
    statusBadge = (
      <div className="flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 shadow-sm">
        <WifiOff className="h-3 w-3 text-rose-600" />
        <span>Offline</span>
      </div>
    );
  }

  const formatTime = () => {
    if (!lastUpdated) return "Connecting...";
    if (secondsSinceUpdate < 5) return "Just now";
    if (secondsSinceUpdate < 60) return `${secondsSinceUpdate}s ago`;
    const mins = Math.floor(secondsSinceUpdate / 60);
    return `${mins}m ago`;
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {statusBadge}
      <div className="text-xs text-slate-500">
        Updated: <span className="font-medium text-slate-700">{formatTime()}</span>
      </div>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-2xs"
          title="Refresh parking availability"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Sync</span>
        </button>
      )}
    </div>
  );
}
