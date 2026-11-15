"use client";

import { useEffect, useState } from "react";
import {
  Car,
  AlertTriangle,
  Shield,
  FileText,
  Clock,
  CheckCircle2,
  Calendar,
  ChevronRight,
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  Textarea,
  Label,
} from "@/components/ui";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";

interface Vehicle {
  id: string;
  displayPlate: string;
  vehicleType: string;
  permitStatus: string;
  allowedZone?: { code: string; name: string };
  permitValidUntil?: string;
}

interface Violation {
  id: string;
  plateInput: string;
  status: string;
  occurredAt: string;
  dueAt?: string | null;
  notes?: string;
  zone: { code: string; name: string };
  violationType: { name: string; severity: string };
  evidenceFiles?: { id: string; originalFilename: string }[];
  appeals?: { id: string; status: string; reason: string; decisionReason?: string }[];
}

export default function OwnerDashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);

  // Appeal modal state
  const [appealTargetViolation, setAppealTargetViolation] = useState<Violation | null>(null);
  const [appealReason, setAppealReason] = useState("");
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState<string | null>(null);
  const [appealError, setAppealError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const [vehRes, violRes] = await Promise.all([
        fetch("/api/vehicles"),
        fetch("/api/violations"),
      ]);

      const vehJson = await vehRes.json();
      const violJson = await violRes.json();

      if (vehJson.data) setVehicles(vehJson.data);
      if (violJson.data) setViolations(violJson.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleFileAppeal() {
    if (!appealTargetViolation) return;
    if (appealReason.trim().length < 10) {
      setAppealError("Please provide a detailed reason (at least 10 characters)");
      return;
    }

    setSubmittingAppeal(true);
    setAppealError(null);

    try {
      const res = await fetch(`/api/violations/${appealTargetViolation.id}/appeal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: appealReason.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        setAppealError(json.error || "Failed to submit appeal");
        setSubmittingAppeal(false);
        return;
      }

      setAppealSuccess("Your appeal has been submitted for independent campus review.");
      setTimeout(() => {
        setAppealTargetViolation(null);
        setAppealReason("");
        setAppealSuccess(null);
        loadData();
      }, 1500);
    } catch {
      setAppealError("Network connection error");
    } finally {
      setSubmittingAppeal(false);
    }
  }

  const activeWarnings = violations.filter((v) => v.status === "WARNING_ISSUED");

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vehicle Owner Portal</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your registered vehicles, review active campus warnings, and file due-process appeals.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Registered Vehicles
            </CardTitle>
            <Car className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vehicles.length}</div>
            <p className="text-xs text-gray-400 mt-1">Active on campus file</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active Warnings
            </CardTitle>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeWarnings.length}</div>
            <p className="text-xs text-amber-600 mt-1">Warning pilot notices</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Appeals Filed
            </CardTitle>
            <Shield className="h-5 w-5 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {violations.filter((v) => v.appeals && v.appeals.length > 0).length}
            </div>
            <p className="text-xs text-purple-600 mt-1">Due process records</p>
          </CardContent>
        </Card>
      </div>

      {/* Vehicles list */}
      <Card>
        <CardHeader>
          <CardTitle>My Vehicles & Permits</CardTitle>
          <CardDescription>
            Parking permits associated with your student/staff ID
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading vehicles...</div>
          ) : vehicles.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">
              No vehicles currently linked to your profile.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {vehicles.map((v) => (
                <div key={v.id} className="rounded-lg border p-4 flex items-start justify-between bg-white shadow-xs">
                  <div>
                    <span className="font-mono font-bold text-lg text-gray-900">
                      {v.displayPlate}
                    </span>
                    <p className="text-xs text-gray-500 mt-0.5">{v.vehicleType || "Standard Vehicle"}</p>
                    <p className="text-xs text-blue-600 font-medium mt-2">
                      Permitted Zone: {v.allowedZone?.code ?? "General"} ({v.allowedZone?.name ?? "Campus-Wide"})
                    </p>
                  </div>
                  <Badge variant={v.permitStatus === "ACTIVE" ? "default" : "destructive"}>
                    {v.permitStatus}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Warnings & Violations History */}
      <Card>
        <CardHeader>
          <CardTitle>Infraction Notices & Warnings</CardTitle>
          <CardDescription>
            Verified parking violations. You may submit an appeal before the deadline.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading notices...</div>
          ) : violations.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-500 mb-2" />
              <h3 className="text-base font-medium text-gray-900">No active violations</h3>
              <p className="text-xs text-gray-500 mt-1">Your parking record is completely clean!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {violations.map((viol) => {
                const hasPendingAppeal = viol.appeals?.some((a) => a.status === "PENDING");
                const canAppeal =
                  viol.status === "WARNING_ISSUED" && !hasPendingAppeal;

                return (
                  <div key={viol.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-gray-900 text-base">
                          {viol.plateInput}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            viol.status as any
                          )}`}
                        >
                          {getStatusLabel(viol.status as any)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mt-1">
                        <strong>{viol.violationType.name}</strong> • Observed in {viol.zone.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Date: {new Date(viol.occurredAt).toLocaleDateString()}
                        {viol.dueAt && ` • Appeal Deadline: ${new Date(viol.dueAt).toLocaleDateString()}`}
                      </p>

                      {viol.appeals && viol.appeals.length > 0 && (
                        <div className="mt-2 rounded bg-purple-50 p-2 text-xs text-purple-900 border border-purple-200">
                          <strong>Appeal Status: {viol.appeals[0].status}</strong>
                          {viol.appeals[0].decisionReason && (
                            <p className="mt-0.5">Decision: {viol.appeals[0].decisionReason}</p>
                          )}
                        </div>
                      )}
                    </div>

                    {canAppeal && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAppealTargetViolation(viol);
                          setAppealReason("");
                          setAppealError(null);
                        }}
                      >
                        <Shield className="h-4 w-4 mr-1 text-purple-600" />
                        Appeal Warning
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* File Appeal Modal */}
      {appealTargetViolation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">
              Submit Parking Appeal
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Contesting Notice #{appealTargetViolation.id.slice(-6)} for {appealTargetViolation.plateInput}
            </p>

            {appealError && (
              <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-200">
                {appealError}
              </div>
            )}

            {appealSuccess && (
              <div className="mt-3 rounded-md bg-green-50 p-2 text-xs text-green-700 border border-green-200">
                {appealSuccess}
              </div>
            )}

            <div className="mt-4">
              <Label htmlFor="appealReason">Reason for Appeal</Label>
              <Textarea
                id="appealReason"
                placeholder="Explain why this notice should be reconsidered (e.g. valid day pass was displayed, medical emergency, vehicle was attended)..."
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                className="mt-1"
                rows={4}
                required
              />
              <p className="text-xs text-gray-400 mt-1">
                Your appeal will be independently reviewed by the parking appeals panel.
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => setAppealTargetViolation(null)}
                disabled={submittingAppeal}
              >
                Cancel
              </Button>
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={handleFileAppeal}
                disabled={submittingAppeal}
              >
                {submittingAppeal ? "Submitting..." : "Submit Appeal"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
