"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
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

type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

interface ViolationType {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  severity: Severity;
  warningAmount?: number | null;
  fineAmount?: number | null;
  active: boolean;
}

export default function AdminViolationTypesPage() {
  const [types, setTypes] = useState<ViolationType[]>([]);
  const [loading, setLoading] = useState(true);

  // New type modal
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("MEDIUM");
  const [fineAmount, setFineAmount] = useState("50");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadTypes() {
    setLoading(true);
    try {
      const res = await fetch("/api/violation-types");
      const json = await res.json();
      if (json.data) setTypes(json.data);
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
        const res = await fetch("/api/violation-types");
        const json = await res.json();
        if (!ignore && json.data) setTypes(json.data);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/violation-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim() || undefined,
          severity,
          warningAmount: 0,
          fineAmount: parseFloat(fineAmount) || 0,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create violation type");
        setSaving(false);
        return;
      }

      setShowModal(false);
      setCode("");
      setName("");
      setDescription("");
      loadTypes();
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
          <h1 className="text-2xl font-bold text-gray-900">⚠️ Violation Types & Policy</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure infraction codes, severity levels, and base fine amounts in ₹ (Warning-Only Pilot active).
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Infraction Type
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configured Categories ({types.length})</CardTitle>
          <CardDescription>
            Infraction rules available to enforcement officers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading categories...</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {types.map((vt) => (
                <div key={vt.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                        {vt.code}
                      </span>
                      <h4 className="font-semibold text-gray-900">{vt.name}</h4>
                      <Badge
                        variant={
                          vt.severity === "CRITICAL" || vt.severity === "HIGH"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {vt.severity}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{vt.description}</p>
                  </div>

                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <span className="text-xs text-gray-400 block">Fine (Post-Pilot)</span>
                      <span className="font-mono font-bold text-gray-900 text-sm">
                        ₹{Number(vt.fineAmount ?? 0).toFixed(2)}
                      </span>
                    </div>
                    <Badge variant="default" className="bg-amber-100 text-amber-800 border border-amber-200">
                      Pilot: ₹0 (Warning)
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">New Violation Type</h3>

            {error && (
              <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="vtCode">Code (e.g. NO_PERMIT)</Label>
                <Input
                  id="vtCode"
                  placeholder="FIRE_LANE"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="uppercase font-mono"
                  required
                />
              </div>

              <div>
                <Label htmlFor="vtName">Display Name</Label>
                <Input
                  id="vtName"
                  placeholder="Blocking Emergency Access"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="vtSev">Severity</Label>
                <Select
                  id="vtSev"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as Severity)}
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="vtFine">Standard Fine Amount (₹)</Label>
                <Input
                  id="vtFine"
                  type="number"
                  placeholder="50"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="vtDesc">Description</Label>
                <Textarea
                  id="vtDesc"
                  placeholder="Policy details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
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
                  {saving ? "Saving..." : "Create Violation Type"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

