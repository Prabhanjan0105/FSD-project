"use client";

import { useEffect, useState } from "react";
import { MapPin, Plus, CheckCircle, AlertTriangle } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
} from "@/components/ui";

interface Zone {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  mapReference?: string | null;
  active: boolean;
}

export default function AdminZonesPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  // New zone modal
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mapReference, setMapReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadZones() {
    setLoading(true);
    try {
      const res = await fetch("/api/parking-zones");
      const json = await res.json();
      if (json.data) setZones(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadZones();
  }, []);

  async function handleCreateZone(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/parking-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim() || undefined,
          mapReference: mapReference.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create zone");
        setSaving(false);
        return;
      }

      setShowModal(false);
      setCode("");
      setName("");
      setDescription("");
      setMapReference("");
      loadZones();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📍 Campus Parking Zones</h1>
          <p className="mt-1 text-sm text-gray-500">
            Define authorized parking zones, designated permits, and campus map grid references.
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Zone
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configured Zones ({zones.length})</CardTitle>
          <CardDescription>
            Zones enforced by campus security and staff
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading zones...</div>
          ) : zones.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">No zones configured yet.</div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {zones.map((z) => (
                <div key={z.id} className="rounded-lg border p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-100 font-mono font-bold text-blue-700 text-sm">
                      {z.code}
                    </span>
                    <Badge variant={z.active ? "default" : "secondary"}>
                      {z.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-gray-900">{z.name}</h4>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                    {z.description || "No description provided."}
                  </p>
                  {z.mapReference && (
                    <p className="text-xs text-blue-600 mt-3 font-medium flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> Map: {z.mapReference}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Zone Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">Add Parking Zone</h3>
            <p className="text-xs text-gray-500 mt-1">Configure a new campus enforcement sector</p>

            {error && (
              <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateZone} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="code">Zone Code (e.g. A1, B2)</Label>
                <Input
                  id="code"
                  placeholder="A1"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="uppercase font-mono"
                  required
                />
              </div>

              <div>
                <Label htmlFor="name">Zone Name</Label>
                <Input
                  id="name"
                  placeholder="Main Faculty Lot"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Authorized vehicle types, hours of enforcement..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="mapRef">Map Grid Reference</Label>
                <Input
                  id="mapRef"
                  placeholder="Grid C-4 / Building 10"
                  value={mapReference}
                  onChange={(e) => setMapReference(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Creating..." : "Save Zone"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

