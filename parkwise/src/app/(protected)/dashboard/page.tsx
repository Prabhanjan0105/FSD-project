"use client";

import { useEffect, useState } from "react";
import {
  Car,
  AlertTriangle,
  Shield,
  MapPin,
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Textarea,
  Label,
} from "@/components/ui";
import { getStatusColor, getStatusLabel } from "@/lib/violations/state-machine";
import { ViolationStatus } from "@prisma/client";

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
    let ignore = false;
    async function init() {
      try {
        const [vehRes, violRes] = await Promise.all([
          fetch("/api/vehicles"),
          fetch("/api/violations"),
        ]);

        const vehJson = await vehRes.json();
        const violJson = await violRes.json();

        if (!ignore && vehJson.data) setVehicles(vehJson.data);
        if (!ignore && violJson.data) setViolations(violJson.data);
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

      setAppealSuccess("Your appeal has been submitted for independent campus review. ✅");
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

  // Parking layout zones
  const parkingZones = [
    { code: "A1", name: "Main Building", emoji: "🏢", color: "from-blue-500 to-blue-600", spots: 45, available: 12 },
    { code: "B1", name: "Student North", emoji: "📚", color: "from-green-500 to-emerald-600", spots: 80, available: 34 },
    { code: "B2", name: "Student South", emoji: "🏠", color: "from-purple-500 to-purple-600", spots: 60, available: 18 },
    { code: "C1", name: "Library Zone", emoji: "📖", color: "from-amber-500 to-orange-600", spots: 30, available: 8 },
    { code: "R1", name: "Emergency Only", emoji: "🚨", color: "from-red-500 to-red-600", spots: 10, available: 10 },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 p-6 text-white shadow-xl shadow-blue-500/20">
        <div className="flex items-center gap-3">
          <span className="text-4xl">🎓</span>
          <div>
            <h1 className="text-2xl font-bold">Hey there, Student! 👋</h1>
            <p className="mt-1 text-sm text-blue-100">
              Manage your vehicles, check parking zones, and track any warnings. Stay parked right! 🅿️
            </p>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              🚗 My Vehicles
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
              <Car className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{vehicles.length}</div>
            <p className="text-xs text-blue-600 mt-1 font-medium">Registered on campus 📋</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              ⚠️ Active Warnings
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{activeWarnings.length}</div>
            <p className="text-xs text-amber-600 mt-1 font-medium">Pilot warning notices 📝</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              ⚖️ Appeals Filed
            </CardTitle>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
              <Shield className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">
              {violations.filter((v) => v.appeals && v.appeals.length > 0).length}
            </div>
            <p className="text-xs text-purple-600 mt-1 font-medium">Due process records 📄</p>
          </CardContent>
        </Card>
      </div>

      {/* 🗺️ Campus Parking Layout */}
      <Card className="border-0 shadow-lg overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
          <CardTitle className="flex items-center gap-2">
            <span className="text-xl">🗺️</span> Campus Parking Layout
          </CardTitle>
          <CardDescription className="text-slate-300">
            Real-time zone overview — find your spot! 🅿️
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 bg-gradient-to-b from-slate-50 to-white">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {parkingZones.map((zone) => (
              <div key={zone.code} className="group relative rounded-2xl border-2 border-dashed border-gray-200 hover:border-blue-400 p-4 text-center transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer bg-white">
                <div className={`mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${zone.color} text-white font-bold text-sm shadow-lg`}>
                  {zone.code}
                </div>
                <span className="text-2xl block mb-1">{zone.emoji}</span>
                <p className="font-semibold text-gray-900 text-xs">{zone.name}</p>
                <div className="mt-2 flex items-center justify-center gap-1">
                  <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse"></div>
                  <span className="text-[11px] text-gray-500">{zone.available}/{zone.spots} spots</span>
                </div>
                {/* Mini parking bay visual */}
                <div className="mt-2 grid grid-cols-5 gap-0.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-sm ${i < zone.available ? 'bg-green-300' : 'bg-red-300'}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-center gap-6 text-xs text-gray-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-400"></span> Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400"></span> Occupied</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400"></span> Reserved</span>
          </div>
        </CardContent>
      </Card>

      {/* Vehicles list */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-xl">🚗</span> My Vehicles & Permits
          </CardTitle>
          <CardDescription>
            Parking permits associated with your student/staff ID 🎫
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              <span className="text-2xl block mb-2">⏳</span>Loading vehicles...
            </div>
          ) : vehicles.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">
              <span className="text-3xl block mb-2">🚙</span>
              No vehicles currently linked to your profile.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {vehicles.map((v) => (
                <div key={v.id} className="rounded-2xl border-2 p-4 flex items-start justify-between bg-gradient-to-br from-white to-blue-50/30 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🚘</span>
                      <span className="font-mono font-bold text-lg text-gray-900">
                        {v.displayPlate}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 ml-8">{v.vehicleType || "Standard Vehicle"}</p>
                    <p className="text-xs text-blue-600 font-medium mt-2 ml-8 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Zone: {v.allowedZone?.code ?? "General"} ({v.allowedZone?.name ?? "Campus-Wide"})
                    </p>
                  </div>
                  <Badge variant={v.permitStatus === "ACTIVE" ? "default" : "destructive"} className={v.permitStatus === "ACTIVE" ? "bg-green-100 text-green-700" : ""}>
                    {v.permitStatus === "ACTIVE" ? "✅ " : "❌ "}{v.permitStatus}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Warnings & Violations History */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-xl">📋</span> Infraction Notices & Warnings
          </CardTitle>
          <CardDescription>
            Verified parking violations. You may submit an appeal before the deadline ⏰
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              <span className="text-2xl block mb-2">⏳</span>Loading notices...
            </div>
          ) : violations.length === 0 ? (
            <div className="py-12 text-center">
              <span className="text-5xl block mb-3">🎉</span>
              <h3 className="text-base font-medium text-gray-900">No active violations!</h3>
              <p className="text-xs text-gray-500 mt-1">Your parking record is completely clean! Keep it up! 🌟</p>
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
                        <span className="text-lg">🚘</span>
                        <span className="font-mono font-bold text-gray-900 text-base">
                          {viol.plateInput}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            viol.status as ViolationStatus
                          )}`}
                        >
                          {getStatusLabel(viol.status as ViolationStatus)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mt-1 ml-8">
                        <strong>{viol.violationType.name}</strong> • Observed in {viol.zone.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5 ml-8">
                        📅 {new Date(viol.occurredAt).toLocaleDateString()}
                        {viol.dueAt && ` • ⏰ Appeal Deadline: ${new Date(viol.dueAt).toLocaleDateString()}`}
                      </p>

                      {viol.appeals && viol.appeals.length > 0 && (
                        <div className="mt-2 ml-8 rounded-xl bg-purple-50 p-2.5 text-xs text-purple-900 border border-purple-200">
                          <strong>⚖️ Appeal Status: {viol.appeals[0].status}</strong>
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
                        className="border-purple-300 hover:bg-purple-50 hover:border-purple-400"
                        onClick={() => {
                          setAppealTargetViolation(viol);
                          setAppealReason("");
                          setAppealError(null);
                        }}
                      >
                        <Shield className="h-4 w-4 mr-1 text-purple-600" />
                        ⚖️ Appeal Warning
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <span>⚖️</span> Submit Parking Appeal
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Contesting Notice #{appealTargetViolation.id.slice(-6)} for 🚘 {appealTargetViolation.plateInput}
            </p>

            {appealError && (
              <div className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
                ❌ {appealError}
              </div>
            )}

            {appealSuccess && (
              <div className="mt-3 rounded-lg bg-green-50 p-2.5 text-xs text-green-700 border border-green-200">
                ✅ {appealSuccess}
              </div>
            )}

            <div className="mt-4">
              <Label htmlFor="appealReason">📝 Reason for Appeal</Label>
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
                🔍 Your appeal will be independently reviewed by the parking appeals panel.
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
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/25"
                onClick={handleFileAppeal}
                disabled={submittingAppeal}
              >
                {submittingAppeal ? "⏳ Submitting..." : "🚀 Submit Appeal"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
