"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileWarning,
  Plus,
  Clock,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";
import { ViolationStatus } from "@prisma/client";

interface ViolationItem {
  id: string;
  plateInput: string;
  status: ViolationStatus;
  occurredAt: string;
  notes?: string;
  zone: { code: string; name: string };
  violationType: { name: string; severity: string };
  evidenceFiles?: { id: string }[];
}

export default function EnforcementDashboard() {
  const [violations, setViolations] = useState<ViolationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      try {
        const res = await fetch("/api/violations?myReports=true");
        const json = await res.json();
        if (json.data) setViolations(json.data);
      } catch (err) {
        console.error("Failed to load reports", err);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const totalSubmitted = violations.length;
  const pendingReview = violations.filter(
    (v) => v.status === "NEEDS_REVIEW" || v.status === "SUBMITTED"
  ).length;
  const warningsIssued = violations.filter(
    (v) => v.status === "WARNING_ISSUED"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            🛡️ Enforcement Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Document campus parking infractions. Phase 1 operates under a human-reviewed warning pilot 🚧
          </p>
        </div>
        <Link href="/enforcement/new">
          <Button size="lg" className="shadow-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
            <Plus className="h-5 w-5 mr-1" />
            🚨 Report New Infraction
          </Button>
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              📊 Total Reports Filed
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
              <FileWarning className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalSubmitted}</div>
            <p className="text-xs text-blue-600 mt-1 font-medium">Logged by your unit 📝</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              ⏳ Awaiting Verification
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingReview}</div>
            <p className="text-xs text-amber-600 mt-1 font-medium">In reviewer queue 🔍</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              ✅ Warnings Issued
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{warningsIssued}</div>
            <p className="text-xs text-green-600 mt-1 font-medium">Verified by campus reviewers ✨</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent submissions list */}
      <Card className="border-0 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <span>📋</span> Recent Submissions
            </CardTitle>
            <CardDescription>
              Violation reports logged in the field 🏫
            </CardDescription>
          </div>
          <Link
            href="/enforcement/new"
            className="text-sm font-medium text-blue-600 hover:underline flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> New Report
          </Link>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              <span className="text-3xl block mb-2">⏳</span>
              Loading recent reports...
            </div>
          ) : violations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="text-5xl mb-3">🅿️</span>
              <h3 className="text-base font-medium text-gray-900">
                No reports submitted yet
              </h3>
              <p className="mt-1 text-sm text-gray-500 max-w-sm">
                Document unauthorized or improperly parked vehicles on campus to initiate review 🔍
              </p>
              <Link href="/enforcement/new" className="mt-4">
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
                  <Plus className="h-4 w-4 mr-1" />
                  🚨 Create First Report
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {violations.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between py-4 hover:bg-blue-50/40 rounded-xl px-3 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-700 font-mono font-bold text-white text-sm shadow-lg">
                      {v.zone.code}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 font-mono text-base">
                          🚘 {v.plateInput}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            v.status
                          )}`}
                        >
                          {getStatusLabel(v.status)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-0.5">
                        {v.violationType.name} • {v.zone.name}
                      </p>
                      {v.notes && (
                        <p className="text-xs text-gray-400 mt-1 line-clamp-1 italic">
                          &ldquo;{v.notes}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-gray-400">
                      📅 {new Date(v.occurredAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <span className="text-xs text-blue-600 hover:underline inline-flex items-center gap-0.5 mt-1 font-medium">
                      View Details <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
