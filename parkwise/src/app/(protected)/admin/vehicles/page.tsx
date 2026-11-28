"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  CheckCircle2,
  FileSpreadsheet,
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

interface VehicleItem {
  id: string;
  displayPlate: string;
  normalizedPlate: string;
  ownerReference?: string | null;
  vehicleType?: string | null;
  permitStatus: string;
  allowedZone?: { code: string; name: string } | null;
  permitValidUntil?: string | null;
}

interface Zone {
  id: string;
  code: string;
  name: string;
}

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Single Vehicle Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [plate, setPlate] = useState("");
  const [ownerRef, setOwnerRef] = useState("");
  const [vehType, setVehType] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [permitStatus, setPermitStatus] = useState("ACTIVE");
  const [savingSingle, setSavingSingle] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);

  // CSV Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvContent, setCsvContent] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    totalRows: number;
    imported: number;
    skipped: number;
    errors: { row: number; plate: string; error: string }[];
  } | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const [vRes, zRes] = await Promise.all([
        fetch(`/api/vehicles${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`),
        fetch("/api/parking-zones"),
      ]);
      const vJson = await vRes.json();
      const zJson = await zRes.json();
      if (vJson.data) setVehicles(vJson.data);
      if (zJson.data) setZones(zJson.data);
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
        const [vRes, zRes] = await Promise.all([
          fetch(`/api/vehicles${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`),
          fetch("/api/parking-zones"),
        ]);
        const vJson = await vRes.json();
        const zJson = await zRes.json();
        if (!ignore && vJson.data) setVehicles(vJson.data);
        if (!ignore && zJson.data) setZones(zJson.data);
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
  }, [searchQuery]);

  async function handleCreateSingle(e: React.FormEvent) {
    e.preventDefault();
    setSingleError(null);
    setSavingSingle(true);

    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayPlate: plate.trim().toUpperCase(),
          ownerReference: ownerRef.trim() || undefined,
          vehicleType: vehType.trim() || undefined,
          allowedZoneId: zoneId || undefined,
          permitStatus,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setSingleError(json.error || "Failed to create vehicle");
        setSavingSingle(false);
        return;
      }

      setShowAddModal(false);
      setPlate("");
      setOwnerRef("");
      setVehType("");
      loadData();
    } catch {
      setSingleError("Network error");
    } finally {
      setSavingSingle(false);
    }
  }

  async function handleBatchImport() {
    if (!csvContent.trim()) {
      alert("Please paste CSV data or choose a file.");
      return;
    }

    setImporting(true);
    setImportResult(null);

    // Parse CSV lines
    const lines = csvContent.trim().split("\n");
    const rows = [];

    // Header check
    const startIdx = lines[0].toLowerCase().includes("plate") ? 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const cols = line.split(",").map((c) => c.trim().replace(/^["']|["']$/g, ""));
      rows.push({
        plate: cols[0] || "",
        ownerReference: cols[1] || undefined,
        vehicleType: cols[2] || undefined,
        allowedZoneCode: cols[3] || undefined,
        permitStatus: (cols[4] as "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED") || "ACTIVE",
      });
    }

    try {
      const res = await fetch("/api/vehicles/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });

      const json = await res.json();
      if (json.data) {
        setImportResult(json.data);
        loadData();
      } else {
        alert(json.error || "Import failed");
      }
    } catch {
      alert("Network error during import");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vehicle Registry</h1>
          <p className="mt-1 text-sm text-gray-500">
            Registered campus vehicles, assigned zones, and student/staff permit validations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setShowImportModal(true)}>
            <FileSpreadsheet className="h-4 w-4 mr-1 text-green-600" />
            Import CSV
          </Button>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Vehicle
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by license plate or owner reference ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadData()}
                className="pl-9"
              />
            </div>
            <Button variant="secondary" onClick={loadData}>
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Vehicles Table */}
      <Card>
        <CardHeader>
          <CardTitle>Registered Vehicles ({vehicles.length})</CardTitle>
          <CardDescription>
            Valid permits currently recognized across campus lots
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading registry...</div>
          ) : vehicles.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">No vehicles found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-gray-50/50 text-xs font-semibold uppercase text-gray-500">
                  <tr>
                    <th className="py-3 px-4">License Plate</th>
                    <th className="py-3 px-4">Owner ID</th>
                    <th className="py-3 px-4">Vehicle Description</th>
                    <th className="py-3 px-4">Permitted Zone</th>
                    <th className="py-3 px-4">Permit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900 text-base">
                        {v.displayPlate}
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-mono text-xs">
                        {v.ownerReference || "—"}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {v.vehicleType || "Standard Vehicle"}
                      </td>
                      <td className="py-3 px-4">
                        {v.allowedZone ? (
                          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            {v.allowedZone.code} — {v.allowedZone.name}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">All Zones / Unrestricted</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={v.permitStatus === "ACTIVE" ? "default" : "destructive"}
                        >
                          {v.permitStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Single Vehicle Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">Register Campus Vehicle</h3>

            {singleError && (
              <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-200">
                {singleError}
              </div>
            )}

            <form onSubmit={handleCreateSingle} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="plateInput">License Plate</Label>
                <Input
                  id="plateInput"
                  placeholder="ABC 1234"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  className="uppercase font-mono font-bold"
                  required
                />
              </div>

              <div>
                <Label htmlFor="ownerId">Owner ID (Student / Staff ID)</Label>
                <Input
                  id="ownerId"
                  placeholder="STU001 or EMP102"
                  value={ownerRef}
                  onChange={(e) => setOwnerRef(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="vehDesc">Vehicle Make / Model / Color</Label>
                <Input
                  id="vehDesc"
                  placeholder="Honda Civic (Grey)"
                  value={vehType}
                  onChange={(e) => setVehType(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="allowedZone">Permitted Campus Zone</Label>
                <Select
                  id="allowedZone"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                >
                  <option value="">Campus-Wide / Unrestricted</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.code} — {z.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="pStatus">Permit Status</Label>
                <Select
                  id="pStatus"
                  value={permitStatus}
                  onChange={(e) => setPermitStatus(e.target.value)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="NONE">NONE</option>
                </Select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  disabled={savingSingle}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={savingSingle}>
                  {savingSingle ? "Saving..." : "Register Vehicle"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Batch Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900">
              Batch Import Vehicles (CSV)
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Upload or paste vehicle records. The system will validate duplicate plates and zone codes before applying.
            </p>

            <div className="mt-3 rounded-md bg-blue-50 p-3 text-xs text-blue-900 border border-blue-200">
              <span className="font-semibold block mb-1">Expected Format:</span>
              <code>Plate, OwnerReference, VehicleType, ZoneCode, PermitStatus</code>
              <button
                type="button"
                onClick={() =>
                  setCsvContent(
                    `Plate,OwnerReference,VehicleType,ZoneCode,PermitStatus\nCAL9922,STU010,Toyota Camry,B1,ACTIVE\nTEX4411,STU011,Ford Mustang,B2,ACTIVE\nNY8822,FAC005,BMW 3-Series,A1,ACTIVE`
                  )
                }
                className="block mt-2 font-medium text-blue-700 underline text-xs"
              >
                Insert sample CSV template
              </button>
            </div>

            {importResult && (
              <div className="mt-4 rounded-md border p-3 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>
                    Imported {importResult.imported} of {importResult.totalRows} records.
                  </span>
                </div>
                {importResult.errors.length > 0 && (
                  <div className="rounded bg-red-50 p-2 text-red-700 space-y-1">
                    <span className="font-semibold block">Validation Errors:</span>
                    {importResult.errors.map((e, idx) => (
                      <p key={idx}>
                        Row {e.row} ({e.plate}): {e.error}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4">
              <Label htmlFor="csvText">Paste CSV Data</Label>
              <Textarea
                id="csvText"
                rows={8}
                placeholder="Plate,OwnerReference,VehicleType,ZoneCode,PermitStatus..."
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                className="font-mono text-xs mt-1"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowImportModal(false);
                  setImportResult(null);
                }}
                disabled={importing}
              >
                Close
              </Button>
              <Button onClick={handleBatchImport} disabled={importing}>
                {importing ? "Validating & Importing..." : "Validate & Import"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

