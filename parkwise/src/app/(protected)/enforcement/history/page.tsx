"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ScrollText,
  Search,
  Filter,
  Plus,
  Eye,
  ChevronLeft,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";
import { ViolationStatus } from "@prisma/client";

interface HistoryViolation {
  id: string;
  plateInput: string;
  status: ViolationStatus;
  occurredAt: string;
  submittedAt?: string | null;
  notes?: string | null;
  zone: { code: string; name: string };
  violationType: { name: string; severity: string };
  vehicle?: { displayPlate: string; permitStatus: string } | null;
  evidenceFiles?: { id: string; originalFilename: string }[];
  reviews?: { id: string; action: string; reason?: string | null; createdAt: string }[];
}

export default function EnforcementHistoryPage() {
  const [reports, setReports] = useState<HistoryViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedReport, setSelectedReport] = useState<HistoryViolation | null>(null);

  async function loadReports() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      q.set("myReports", "true");
      if (statusFilter !== "ALL") q.set("status", statusFilter);
      if (searchQuery) q.set("search", searchQuery);

      const res = await fetch(`/api/violations?${q.toString()}`);
      const json = await res.json();
      if (json.data) setReports(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const q = new URLSearchParams();
        q.set("myReports", "true");
        if (statusFilter !== "ALL") q.set("status", statusFilter);

        const res = await fetch(`/api/violations?${q.toString()}`);
        const json = await res.json();
        if (!ignore && json.data) setReports(json.data);
      } catch (err) {
        console.error(err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/enforcement"
              className="text-xs font-medium text-gray-500 hover:text-gray-900 inline-flex items-center gap-1"
            >
              <ChevronLeft className="h-3 w-3" /> Enforcement
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">My Field Reports</h1>
          <p className="mt-1 text-sm text-gray-500">
            Audit history of all parking infraction reports logged by your account.
          </p>
        </div>

        <Link href="/enforcement/new">
          <Button>
            <Plus className="h-4 w-4 mr-1" /> New Report
          </Button>
        </Link>
      </div>

      {/* Filter toolbar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by license plate or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadReports()}
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="DRAFT">Drafts</option>
                <option value="NEEDS_REVIEW">Needs Review (Pending)</option>
                <option value="WARNING_ISSUED">Warning Issued</option>
                <option value="SUBMITTED">Under Clarification</option>
                <option value="REJECTED">Rejected</option>
              </Select>
            </div>
            <Button variant="outline" onClick={loadReports}>
              <Filter className="h-4 w-4 mr-1" /> Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle>Submission History ({reports.length})</CardTitle>
          <CardDescription>
            Chronological record of reported vehicles and reviewer outcomes
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading your history...</div>
          ) : reports.length === 0 ? (
            <div className="py-12 text-center">
              <ScrollText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <h3 className="text-base font-medium text-gray-900">No reports found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Reports you create will appear here along with their review status.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-gray-50/50 text-xs font-semibold uppercase text-gray-500">
                  <tr>
                    <th className="py-3 px-4">Plate</th>
                    <th className="py-3 px-4">Zone</th>
                    <th className="py-3 px-4">Infraction</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reports.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">
                        {r.plateInput}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-800">
                        {r.zone.code} — {r.zone.name}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {r.violationType.name}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            r.status
                          )}`}
                        >
                          {getStatusLabel(r.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-500">
                        {new Date(r.occurredAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedReport(r)}
                        >
                          <Eye className="h-4 w-4 mr-1" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Report #{selectedReport.id.slice(-6)}
                </h3>
                <span className="font-mono font-bold text-blue-600 text-sm">
                  {selectedReport.plateInput}
                </span>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor(
                  selectedReport.status
                )}`}
              >
                {getStatusLabel(selectedReport.status)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-gray-50 rounded-lg border">
                <span className="text-xs text-gray-500 uppercase block font-semibold">
                  Location & Time
                </span>
                <p className="font-medium text-gray-900 mt-1">
                  {selectedReport.zone.code} ({selectedReport.zone.name})
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {new Date(selectedReport.occurredAt).toLocaleString()}
                </p>
              </div>

              <div className="p-3 bg-gray-50 rounded-lg border">
                <span className="text-xs text-gray-500 uppercase block font-semibold">
                  Infraction Category
                </span>
                <p className="font-medium text-gray-900 mt-1">
                  {selectedReport.violationType.name}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Severity: {selectedReport.violationType.severity}
                </p>
              </div>
            </div>

            {selectedReport.notes && (
              <div className="p-3 bg-gray-50 rounded-lg border text-sm">
                <span className="text-xs text-gray-500 uppercase block font-semibold">
                  My Observation Notes
                </span>
                <p className="text-gray-800 mt-1 italic">&ldquo;{selectedReport.notes}&rdquo;</p>
              </div>
            )}

            {selectedReport.reviews && selectedReport.reviews.length > 0 && (
              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200 text-sm">
                <span className="text-xs text-blue-800 uppercase block font-semibold">
                  Reviewer Decision & Feedback
                </span>
                <p className="text-blue-900 font-medium mt-1">
                  Action: {selectedReport.reviews[0].action}
                </p>
                {selectedReport.reviews[0].reason && (
                  <p className="text-xs text-blue-700 mt-0.5">
                    Note: {selectedReport.reviews[0].reason}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t">
              <Button variant="outline" onClick={() => setSelectedReport(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

