"use client";

import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui";
import {
  ArrowRightLeft,
  FileWarning,
  CreditCard,
  ScrollText,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  Shield,
} from "lucide-react";
import { RecentActivityData } from "@/lib/services/analytics.service";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";

interface ActivityTabsProps {
  data: RecentActivityData;
}

export function ActivityTabs({ data }: ActivityTabsProps) {
  const [activeTab, setActiveTab] = useState<"movements" | "violations" | "payments" | "audit">(
    "movements"
  );

  const { entriesExits, violations, payments, auditLogs } = data;

  return (
    <Card className="border border-slate-200/80 shadow-sm rounded-2xl overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              Live Campus Activity Feeds
            </CardTitle>
            <CardDescription className="text-xs">
              Chronological telemetry covering gate movements, infractions, payments, and system audits
            </CardDescription>
          </div>

          {/* Tab buttons */}
          <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl self-start sm:self-auto">
            <button
              onClick={() => setActiveTab("movements")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "movements"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Gate Movements ({entriesExits.length})
            </button>
            <button
              onClick={() => setActiveTab("violations")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "violations"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileWarning className="h-3.5 w-3.5" />
              Infractions ({violations.length})
            </button>
            <button
              onClick={() => setActiveTab("payments")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "payments"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Settlements ({payments.length})
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "audit"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              Audit Log ({auditLogs.length})
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Movements Tab */}
        {activeTab === "movements" && (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {entriesExits.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recent vehicle entries or exits recorded for this period.
              </div>
            ) : (
              entriesExits.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        item.action === "ENTRY"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : "bg-purple-100 text-purple-800 border border-purple-200"
                      }`}
                    >
                      {item.action === "ENTRY" ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {item.plateNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.action === "ENTRY"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-purple-50 text-purple-700 border border-purple-200"
                          }`}
                        >
                          {item.action === "ENTRY" ? "ARRIVED" : "DEPARTED"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Zone: <strong className="text-slate-700">{item.zoneCode}</strong> • {item.zoneName}
                      </p>
                    </div>
                  </div>

                  <div className="text-right text-xs text-slate-400 font-mono">
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    <span className="text-[10px] text-slate-400 block font-sans">
                      {new Date(item.timestamp).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Violations Tab */}
        {activeTab === "violations" && (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {violations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recent parking infractions logged.
              </div>
            ) : (
              violations.map((v) => (
                <div
                  key={v.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-red-100 text-red-800 border border-red-200 flex items-center justify-center font-bold text-xs">
                      <FileWarning className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {v.plateInput}
                        </span>
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${getStatusColor(
                            v.status
                          )}`}
                        >
                          {getStatusLabel(v.status)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <strong>{v.violationName}</strong> • Observed in Zone {v.zoneCode}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono font-bold text-xs text-slate-900 block">
                      ₹{v.fineAmount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(v.occurredAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === "payments" && (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {payments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No payment transactions recorded for this period.
              </div>
            ) : (
              payments.map((p) => (
                <div
                  key={p.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs">
                      ₹
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {p.plateNumber}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 font-mono">Ref: {p.reference}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono font-extrabold text-sm text-emerald-600 block">
                      +₹{p.amount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(p.paidAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Audit Tab */}
        {activeTab === "audit" && (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No administrative log actions in this window.
              </div>
            ) : (
              auditLogs.map((a) => (
                <div
                  key={a.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-xs shadow-xs">
                      <Shield className="h-4 w-4 text-blue-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                          {a.action}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          by <strong>{a.actorName}</strong>
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 italic">&ldquo;{a.reason}&rdquo;</p>
                    </div>
                  </div>

                  <div className="text-right text-[11px] text-slate-400 font-mono">
                    {new Date(a.createdAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
