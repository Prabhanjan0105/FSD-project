"use client";

import { useEffect, useState } from "react";
import {
  Shield,
  CheckCircle,
  XCircle,
} from "lucide-react";
import {
  Button,
  Textarea,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
} from "@/components/ui";

interface AppealRecord {
  id: string;
  violationId: string;
  reason: string;
  status: "PENDING" | "UPHELD" | "REJECTED";
  submittedAt: string;
  decisionReason?: string | null;
  decidedAt?: string | null;
  owner: { name: string; email: string };
  violation: {
    id: string;
    plateInput: string;
    occurredAt: string;
    zone: { code: string; name: string };
    violationType: { name: string };
  } | null;
}

export default function ReviewAppealsPage() {
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppeal, setSelectedAppeal] = useState<AppealRecord | null>(null);
  const [decisionReason, setDecisionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadAppeals() {
    setLoading(true);
    try {
      const res = await fetch("/api/appeals");
      const json = await res.json();
      if (json.data) setAppeals(json.data);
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
        const res = await fetch("/api/appeals");
        const json = await res.json();
        if (!ignore && json.data) setAppeals(json.data);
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

  async function handleDecision(status: "UPHELD" | "REJECTED") {
    if (!selectedAppeal) return;
    if (!decisionReason.trim()) {
      alert("A reason is required for the appeal decision.");
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch(`/api/appeals/${selectedAppeal.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          decisionReason: decisionReason.trim(),
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        alert(json.error || "Decision failed");
        setProcessing(false);
        return;
      }

      setFeedback(
        status === "UPHELD"
          ? "Appeal Upheld — Warning has been officially waived."
          : "Appeal Rejected — Infraction warning upheld."
      );

      setTimeout(() => {
        setSelectedAppeal(null);
        setDecisionReason("");
        setFeedback(null);
        loadAppeals();
      }, 1200);
    } catch {
      alert("Network error");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appeals Queue</h1>
          <p className="mt-1 text-sm text-gray-500">
            Fair review of appeals submitted by vehicle owners. (Independent Verification)
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Appeals ({appeals.length})</CardTitle>
          <CardDescription>
            Examine student and staff appeal statements against evidence
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading appeals...
            </div>
          ) : appeals.length === 0 ? (
            <div className="py-12 text-center">
              <Shield className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <h3 className="text-base font-medium text-gray-900">
                No active appeals
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                When vehicle owners contest warnings, their appeals will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {appeals.map((app) => (
                <div
                  key={app.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-900">
                        {app.violation?.plateInput ?? "Vehicle"}
                      </span>
                      <Badge
                        variant={
                          app.status === "PENDING"
                            ? "secondary"
                            : app.status === "UPHELD"
                            ? "default"
                            : "destructive"
                        }
                      >
                        {app.status}
                      </Badge>
                      <span className="text-xs text-gray-400">
                        Contesting: {app.violation?.violationType.name}
                      </span>
                    </div>

                    <p className="text-sm text-gray-800 bg-gray-50 p-2.5 rounded-md italic border">
                      &ldquo;{app.reason}&rdquo;
                    </p>

                    <p className="text-xs text-gray-400">
                      Filed by {app.owner.name} • {new Date(app.submittedAt).toLocaleDateString()}
                    </p>

                    {app.decisionReason && (
                      <p className="text-xs text-blue-700 mt-1 font-medium">
                        Reviewer Decision: {app.decisionReason}
                      </p>
                    )}
                  </div>

                  {app.status === "PENDING" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedAppeal(app);
                        setDecisionReason("");
                      }}
                      className="shrink-0"
                    >
                      Make Decision
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Decision Modal */}
      {selectedAppeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">
              Appeal Decision: {selectedAppeal.violation?.plateInput}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Contesting: {selectedAppeal.violation?.violationType.name} in {selectedAppeal.violation?.zone.code}
            </p>

            {feedback && (
              <div className="mt-4 rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                {feedback}
              </div>
            )}

            <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-800 border">
              <span className="text-xs font-semibold text-gray-500 uppercase">
                Owner&apos;s Statement
              </span>
              <p className="mt-1 italic">&ldquo;{selectedAppeal.reason}&rdquo;</p>
            </div>

            <div className="mt-4">
              <Label htmlFor="decReason">Official Decision Reason</Label>
              <Textarea
                id="decReason"
                placeholder="Explain the rationale for upholding or rejecting this appeal..."
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                className="mt-1"
                rows={3}
                required
              />
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => setSelectedAppeal(null)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDecision("REJECTED")}
                disabled={processing}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Reject Appeal (Uphold Warning)
              </Button>
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => handleDecision("UPHELD")}
                disabled={processing}
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Uphold Appeal (Waive Warning)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

