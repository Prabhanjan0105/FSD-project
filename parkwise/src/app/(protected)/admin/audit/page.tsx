"use client";

import { useEffect, useState } from "react";
import { ScrollText, Filter, Clock, ShieldCheck, User } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
} from "@/components/ui";

interface AuditLogEntry {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousValueReference?: string | null;
  newValueReference?: string | null;
  reason?: string | null;
  createdAt: string;
  actor?: {
    name: string;
    email: string;
    role: string;
  } | null;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await fetch("/api/audit-logs");
        const json = await res.json();
        if (json.data) setLogs(json.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Immutable Audit Trail</h1>
          <p className="mt-1 text-sm text-gray-500">
            Append-only security and accountability log. Every violation status transition, review decision, and appeal is recorded.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
          <ShieldCheck className="h-3.5 w-3.5" /> Append-Only Log Active
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Activity Log ({logs.length})</CardTitle>
          <CardDescription>
            Chronological record of sensitive actions and decision reasons
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading audit history...</div>
          ) : logs.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">No audit records logged yet.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {logs.map((log) => (
                <div key={log.id} className="py-4 space-y-1 hover:bg-gray-50/50 rounded-md px-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs bg-gray-900 text-white px-2 py-0.5 rounded">
                        {log.action}
                      </span>
                      <span className="text-xs text-gray-500 font-medium">
                        Target: {log.entityType} #{log.entityId.slice(-6)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(log.createdAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-600 mt-1">
                    <User className="h-3.5 w-3.5 text-gray-400" />
                    <span>
                      Actor: <strong>{log.actor?.name ?? "System"}</strong> ({log.actor?.role ?? "AUTOMATED"})
                    </span>
                  </div>

                  {log.reason && (
                    <p className="text-xs text-gray-700 bg-gray-50 border p-2 rounded mt-2 italic">
                      &ldquo;{log.reason}&rdquo;
                    </p>
                  )}

                  {(log.previousValueReference || log.newValueReference) && (
                    <div className="mt-1 flex gap-4 text-xs font-mono text-gray-500">
                      {log.previousValueReference && (
                        <span>Prev: {log.previousValueReference}</span>
                      )}
                      {log.newValueReference && (
                        <span>New: {log.newValueReference}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

