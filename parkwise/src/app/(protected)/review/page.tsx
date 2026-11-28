"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle,
  XCircle,
  HelpCircle,
  AlertTriangle,
  Eye,
  Filter,
  Car,
  Search,
} from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
} from "@/components/ui";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";
import { ViolationStatus } from "@prisma/client";

interface ViolationRecord {
  id: string;
  plateInput: string;
  status: ViolationStatus;
  occurredAt: string;
  notes?: string;
  reporterId: string;
  zone: { id: string; code: string; name: string };
  violationType: { id: string; name: string; severity: string };
  vehicle?: {
    id: string;
    displayPlate: string;
    vehicleType?: string;
    permitStatus: string;
    allowedZone?: { code: string; name: string };
  } | null;
  reporter: { name: string; email: string };
  evidenceFiles?: {
    id: string;
    objectKey: string;
    originalFilename: string;
  }[];
}

export default function ReviewQueuePage() {
  const [violations, setViolations] = useState<ViolationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("NEEDS_REVIEW");
  const [searchQuery, setSearchQuery] = useState("");

  // Selected for review modal
  const [selectedViolation, setSelectedViolation] = useState<ViolationRecord | null>(null);
  const [decisionReason, setDecisionReason] = useState("");
  const [actionInProgress, setActionInProgress] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function fetchQueue() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") q.set("status", statusFilter);
      if (searchQuery) q.set("search", searchQuery);

      const res = await fetch(`/api/violations?${q.toString()}`);
      const json = await res.json();
      if (json.data) setViolations(json.data);
    } catch (err) {
      console.error("Failed to load review queue", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const q = new URLSearchParams();
        if (statusFilter && statusFilter !== "ALL") q.set("status", statusFilter);

        const res = await fetch(`/api/violations?${q.toString()}`);
        const json = await res.json();
        if (!ignore && json.data) setViolations(json.data);
      } catch (err) {
        console.error("Failed to load review queue", err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [statusFilter]);

  async function handleDecision(action: "APPROVED" | "REJECTED" | "CLARIFICATION_REQUESTED") {
    if (!selectedViolation) return;
    setFeedback(null);

    if ((action === "REJECTED" || action === "CLARIFICATION_REQUESTED") && !decisionReason.trim()) {
      setFeedback({
        type: "error",
        message: "A reason is mandatory when rejecting or requesting clarification.",
      });
      return;
    }

    setActionInProgress(true);
    try {
      const res = await fetch(`/api/violations/${selectedViolation.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: decisionReason.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Failed to submit review decision",
        });
        setActionInProgress(false);
        return;
      }

      setFeedback({
        type: "success",
        message:
          action === "APPROVED"
            ? "Violation verified! Formal warning issued to vehicle owner."
            : action === "REJECTED"
            ? "Violation rejected. Case closed."
            : "Clarification request returned to reporting officer.",
      });

      setTimeout(() => {
        setSelectedViolation(null);
        setDecisionReason("");
        setFeedback(null);
        fetchQueue();
      }, 1000);
    } catch {
      setFeedback({ type: "error", message: "Network connection error" });
    } finally {
      setActionInProgress(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reviewer Queue</h1>
          <p className="mt-1 text-sm text-gray-500">
            Verify infraction evidence, validate vehicle match, and issue warnings. (Warning-Only Pilot)
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          Human Verification Mandatory
        </span>
      </div>

      {/* Filter toolbar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by plate number or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchQueue()}
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="NEEDS_REVIEW">Needs Review (Pending)</option>
                <option value="WARNING_ISSUED">Warning Issued</option>
                <option value="SUBMITTED">Under Clarification</option>
                <option value="REJECTED">Rejected</option>
                <option value="ALL">All Statuses</option>
              </Select>
            </div>
            <Button variant="outline" onClick={fetchQueue}>
              <Filter className="h-4 w-4 mr-1" /> Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Violations Queue List */}
      <Card>
        <CardHeader>
          <CardTitle>Cases in Queue ({violations.length})</CardTitle>
          <CardDescription>
            Click any row to open the verification inspector
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading cases...
            </div>
          ) : violations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle className="h-12 w-12 text-green-400 mb-3" />
              <h3 className="text-base font-medium text-gray-900">
                Queue is clear
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                No violation reports matching this status filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {violations.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setSelectedViolation(v)}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 px-3 rounded-lg hover:bg-blue-50/40 cursor-pointer transition-colors gap-3"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white font-mono font-bold text-base shadow-sm">
                      {v.zone.code}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 font-mono text-lg">
                          {v.plateInput}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            v.status
                          )}`}
                        >
                          {getStatusLabel(v.status)}
                        </span>
                        {v.vehicle ? (
                          <Badge variant="outline" className="text-xs">
                            Permit: {v.vehicle.permitStatus}
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="text-xs">
                            Unregistered Vehicle
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 mt-1">
                        <strong>{v.violationType.name}</strong> • Observed in {v.zone.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Reported by {v.reporter.name} • {new Date(v.occurredAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 justify-end">
                    {v.evidenceFiles && v.evidenceFiles.length > 0 && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                        📸 {v.evidenceFiles.length} photo attached
                      </span>
                    )}
                    <Button size="sm" variant="outline" className="shrink-0">
                      <Eye className="h-4 w-4 mr-1" /> Inspect & Decide
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Verification Inspector Modal */}
      {selectedViolation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Case Verification #{selectedViolation.id.slice(-6)}
                </h3>
                <p className="text-xs text-gray-500">
                  Carefully verify image evidence and plate identification
                </p>
              </div>
              <button
                onClick={() => setSelectedViolation(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {feedback && (
                <div
                  className={`rounded-md p-3 text-sm flex items-center gap-2 ${
                    feedback.type === "success"
                      ? "bg-green-50 text-green-800 border border-green-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {/* Photo Evidence Section */}
              <div className="rounded-lg border bg-gray-50 p-4">
                <Label className="text-xs font-semibold uppercase text-gray-500">
                  Photographic Evidence
                </Label>
                <div className="mt-2 flex items-center justify-center rounded-md bg-gray-200 h-64 overflow-hidden border">
                  {/* Photo simulation or attached file */}
                  <div className="flex flex-col items-center justify-center text-gray-500 p-4 text-center">
                    <Car className="h-16 w-16 text-gray-400 mb-2" />
                    <p className="font-mono font-bold text-xl text-gray-800">
                      {selectedViolation.plateInput}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Evidence File: {selectedViolation.evidenceFiles?.[0]?.originalFilename ?? "capture.jpg"}
                    </p>
                    <span className="text-xs bg-white text-gray-600 border px-2 py-0.5 rounded mt-2">
                      Zone Marker: {selectedViolation.zone.code} ({selectedViolation.zone.name})
                    </span>
                  </div>
                </div>
              </div>

              {/* Vehicle & Zone Comparison Table */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="rounded-lg border p-3">
                  <span className="text-xs font-semibold uppercase text-gray-400">
                    Infraction Reported
                  </span>
                  <p className="mt-1 font-bold text-gray-900">
                    {selectedViolation.violationType.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Zone: <strong>{selectedViolation.zone.code}</strong> • {selectedViolation.zone.name}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Occurred: {new Date(selectedViolation.occurredAt).toLocaleString()}
                  </p>
                </div>

                <div className="rounded-lg border p-3">
                  <span className="text-xs font-semibold uppercase text-gray-400">
                    Registered Record
                  </span>
                  {selectedViolation.vehicle ? (
                    <>
                      <p className="mt-1 font-bold text-gray-900">
                        Permit: {selectedViolation.vehicle.permitStatus}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Allowed: <strong>{selectedViolation.vehicle.allowedZone?.code ?? "None"}</strong>
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Type: {selectedViolation.vehicle.vehicleType ?? "Vehicle"}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-red-600 font-medium mt-1">
                      No matching registered permit found on campus database.
                    </p>
                  )}
                </div>
              </div>

              {/* Officer Notes */}
              {selectedViolation.notes && (
                <div className="rounded-lg border bg-amber-50/50 border-amber-200 p-3 text-sm">
                  <span className="text-xs font-semibold text-amber-800 uppercase">
                    Field Officer Notes
                  </span>
                  <p className="mt-1 text-gray-800 italic">
                    &ldquo;{selectedViolation.notes}&rdquo;
                  </p>
                </div>
              )}

              {/* Reviewer Note / Reason Input */}
              <div>
                <Label htmlFor="reviewReason">
                  Reviewer Decision Reason / Officer Feedback
                </Label>
                <Textarea
                  id="reviewReason"
                  placeholder="Required for rejections and clarification requests; optional for approval."
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  className="mt-1"
                  rows={2}
                />
              </div>
            </div>

            {/* Decision Actions */}
            <div className="border-t bg-gray-50 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => setSelectedViolation(null)}
                disabled={actionInProgress}
              >
                Close
              </Button>

              <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={actionInProgress}
                  onClick={() => handleDecision("REJECTED")}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Reject
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={actionInProgress}
                  onClick={() => handleDecision("CLARIFICATION_REQUESTED")}
                >
                  <HelpCircle className="h-4 w-4 mr-1" />
                  Clarify
                </Button>

                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                  disabled={actionInProgress}
                  onClick={() => handleDecision("APPROVED")}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Approve & Issue Warning
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
