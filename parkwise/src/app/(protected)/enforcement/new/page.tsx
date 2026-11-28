"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronLeft,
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
  CardFooter,
  Badge,
} from "@/components/ui";
import Link from "next/link";

interface Zone {
  id: string;
  code: string;
  name: string;
}

interface ViolationType {
  id: string;
  code: string;
  name: string;
  severity: string;
}

interface VehicleLookup {
  found: boolean;
  vehicle?: {
    id: string;
    displayPlate: string;
    vehicleType?: string;
    permitStatus: string;
    allowedZone?: { code: string; name: string };
    isExpired: boolean;
  };
}

export default function NewViolationReportPage() {
  const router = useRouter();

  // Form State
  const [plateInput, setPlateInput] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [violationTypeId, setViolationTypeId] = useState("");
  const [occurredAt, setOccurredAt] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [notes, setNotes] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFilename, setPhotoFilename] = useState<string | null>(null);

  // Data Options
  const [zones, setZones] = useState<Zone[]>([]);
  const [violationTypes, setViolationTypes] = useState<ViolationType[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Vehicle lookup feedback
  const [lookup, setLookup] = useState<VehicleLookup | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Fetch zones and violation types
  useEffect(() => {
    async function init() {
      try {
        const [zRes, vtRes] = await Promise.all([
          fetch("/api/parking-zones"),
          fetch("/api/violation-types"),
        ]);
        const zJson = await zRes.json();
        const vtJson = await vtRes.json();
        if (zJson.data) setZones(zJson.data);
        if (vtJson.data) setViolationTypes(vtJson.data);
      } catch (err) {
        console.error("Failed to load initial data", err);
      } finally {
        setLoadingData(false);
      }
    }
    init();
  }, []);

  // Quick lookup when plate changes
  useEffect(() => {
    const trimmed = plateInput.trim();
    if (trimmed.length < 3) {
      const timer = setTimeout(() => {
        setLookup(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(async () => {
      setLookingUp(true);
      try {
        const res = await fetch(`/api/vehicles/lookup?plate=${encodeURIComponent(trimmed)}`);
        const json = await res.json();
        setLookup(json);
      } catch (err) {
        console.error(err);
      } finally {
        setLookingUp(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [plateInput]);

  function handlePhotoCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert("Image must be under 8MB");
      return;
    }

    setPhotoFilename(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(isDraft: boolean, forceSubmit = false) {
    setErrorMessage(null);
    setDuplicateWarning(null);

    if (!plateInput.trim()) {
      setErrorMessage("License plate is required");
      return;
    }
    if (!zoneId) {
      setErrorMessage("Parking zone is required");
      return;
    }
    if (!violationTypeId) {
      setErrorMessage("Violation type is required");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/violations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plateInput: plateInput.trim().toUpperCase(),
          zoneId,
          violationTypeId,
          occurredAt: new Date(occurredAt),
          notes,
          isDraft,
          forceSubmit,
          evidenceFilename: photoFilename ?? (photoPreview ? "captured-evidence.jpg" : undefined),
        }),
      });

      const json = await res.json();

      if (res.status === 409 && json.warning === "POTENTIAL_DUPLICATE") {
        setDuplicateWarning(json.message);
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        setErrorMessage(json.error || "Failed to submit report");
        setSubmitting(false);
        return;
      }

      setSuccessMessage(
        isDraft
          ? "Draft report saved successfully."
          : "Violation report submitted to review queue."
      );

      setTimeout(() => {
        router.push("/enforcement");
        router.refresh();
      }, 1200);
    } catch {
      setErrorMessage("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl pb-16">
      {/* Top back navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/enforcement"
          className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Enforcement
        </Link>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
          Warning-Only Pilot
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Record Parking Infraction</CardTitle>
          <CardDescription>
            Document vehicle location and photographic evidence. All submissions require reviewer verification before notice is issued.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Alerts */}
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="flex items-center gap-2 rounded-md bg-green-50 p-3 text-sm text-green-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {duplicateWarning && (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-amber-900">Duplicate Report Warning</h4>
                  <p className="mt-1">{duplicateWarning}</p>
                  <div className="mt-3 flex gap-3">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleSubmit(false, true)}
                    >
                      Submit Anyway
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDuplicateWarning(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Photo Evidence Capture */}
          <div>
            <Label>Photographic Evidence</Label>
            <div className="mt-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-6 bg-gray-50/50 hover:bg-gray-50 transition-colors">
              {photoPreview ? (
                <div className="relative w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Captured Evidence"
                    className="h-64 w-full rounded-md object-cover shadow-sm"
                  />
                  <div className="mt-3 flex justify-between items-center">
                    <span className="text-xs text-gray-500 truncate max-w-xs">
                      {photoFilename ?? "Attached Photo"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPreview(null);
                        setPhotoFilename(null);
                      }}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove & Retake
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center cursor-pointer">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600 mb-3">
                    <Camera className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    Tap to take photo or upload evidence
                  </span>
                  <span className="text-xs text-gray-400 mt-1">
                    JPEG, PNG up to 8MB • Clear plate & zone marker
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handlePhotoCapture}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Section 2: License Plate & Lookup */}
          <div>
            <Label htmlFor="plate">License Plate Number</Label>
            <div className="relative mt-1">
              <Input
                id="plate"
                placeholder="e.g. ABC 1234"
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value)}
                className="uppercase text-lg tracking-wider font-semibold"
                required
              />
              {lookingUp && (
                <span className="absolute right-3 top-2.5 text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 animate-spin" /> Looking up...
                </span>
              )}
            </div>

            {/* Match Status Card */}
            {lookup && (
              <div className="mt-2 rounded-md border p-3 text-xs">
                {lookup.found && lookup.vehicle ? (
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span className="font-semibold text-gray-900">
                          Permit Match: {lookup.vehicle.displayPlate}
                        </span>
                        <Badge
                          variant={
                            lookup.vehicle.permitStatus === "ACTIVE"
                              ? "default"
                              : "destructive"
                          }
                        >
                          {lookup.vehicle.permitStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-gray-600">
                        Type: {lookup.vehicle.vehicleType ?? "Standard Vehicle"} •
                        Allowed Zone:{" "}
                        <strong className="text-gray-900">
                          {lookup.vehicle.allowedZone?.code ?? "None"} (
                          {lookup.vehicle.allowedZone?.name ?? "No specific zone"})
                        </strong>
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      No campus registration found. Report will enter review queue for manual match.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Zone Selection */}
          <div>
            <Label htmlFor="zone">Observed Campus Zone</Label>
            <Select
              id="zone"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className="mt-1"
              required
            >
              <option value="">Select Zone...</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name}
                </option>
              ))}
            </Select>
          </div>

          {/* Section 4: Violation Type Selection */}
          <div>
            <Label htmlFor="violationType">Violation Category</Label>
            <Select
              id="violationType"
              value={violationTypeId}
              onChange={(e) => setViolationTypeId(e.target.value)}
              className="mt-1"
              required
            >
              <option value="">Select Infraction Type...</option>
              {violationTypes.map((vt) => (
                <option key={vt.id} value={vt.id}>
                  {vt.name} ({vt.severity} Severity)
                </option>
              ))}
            </Select>
          </div>

          {/* Section 5: Occurrence Time */}
          <div>
            <Label htmlFor="occurredAt">Date & Time of Infraction</Label>
            <Input
              id="occurredAt"
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="mt-1"
            />
          </div>

          {/* Section 6: Field Notes */}
          <div>
            <Label htmlFor="notes">Officer Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="e.g. Parked across two bays, blocking entrance to service dock..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1"
              rows={3}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row gap-3 border-t bg-gray-50/50 pt-4">
          <Button
            type="button"
            className="w-full sm:flex-1"
            disabled={submitting || loadingData}
            onClick={() => handleSubmit(false)}
          >
            {submitting ? "Submitting Report..." : "Submit for Verification"}
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled={submitting || loadingData}
            onClick={() => handleSubmit(true)}
          >
            Save Draft
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

