"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LiveAttemptRow {
  id: string;
  examTitle: string;
  studentName: string;
  studentCode: string;
  studentPhone: string;
  answeredCount: number;
  eventsCount: number;
  lastHeartbeatAt: string;
  deadlineAt: string;
}

interface FlaggedEventRow {
  id: string;
  eventType: string;
  studentName: string;
  studentCode: string;
  examTitle: string;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  createdAt: string;
  actor: { name: string; email: string; role: string } | null;
}

export function LiveMonitorConsole() {
  const [liveAttempts, setLiveAttempts] = useState<LiveAttemptRow[]>([]);
  const [recentEvents, setRecentEvents] = useState<FlaggedEventRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (actionQuery: string) => {
    setLoading(true);
    try {
      const [monRes, auditRes] = await Promise.all([
        fetch("/api/admin/monitoring", { cache: "no-store" }),
        fetch(
          `/api/admin/audit-logs?action=${encodeURIComponent(actionQuery)}`,
          { cache: "no-store" }
        ),
      ]);
      if (monRes.ok) {
        const d = await monRes.json();
        setLiveAttempts(d.liveAttempts || []);
        setRecentEvents(d.recentEvents || []);
      }
      if (auditRes.ok) {
        const d = await auditRes.json();
        setAuditLogs(d.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(actionFilter);
  }, [actionFilter, loadAll]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="success">
            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
            System Healthy
          </Badge>
          <Badge variant="blue">
            {liveAttempts.length} Live Attempt(s)
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => loadAll(actionFilter)}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Live Data
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Live Attempts */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#059669]" />
              <CardTitle className="text-base">
                Live In-Progress Exam Attempts
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {liveAttempts.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No students are currently taking a timed exam.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {liveAttempts.map((a) => (
                  <li key={a.id} className="py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B1F3A]">
                        {a.studentName} ({a.studentCode})
                      </span>
                      <Badge variant={a.eventsCount > 0 ? "warning" : "success"}>
                        {a.answeredCount} answered • {a.eventsCount} events
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      {a.examTitle} • Last heartbeat:{" "}
                      {new Date(a.lastHeartbeatAt).toLocaleTimeString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Flagged Exam Events (Human Review Only) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#D97706]" />
              <CardTitle className="text-base">
                Recent Exam Events (Human Review Only)
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {recentEvents.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No tab switches, fullscreen exits, or copy attempts logged.
              </p>
            ) : (
              <ul className="max-h-72 divide-y divide-[#E2E8F0] overflow-auto">
                {recentEvents.map((ev) => (
                  <li key={ev.id} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0B1F3A]">
                        {ev.studentName} ({ev.studentCode})
                      </span>
                      <Badge variant="warning">
                        {ev.eventType.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[#475569]">
                      {ev.examTitle} • {new Date(ev.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Full Audit Log Viewer */}
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-[#1D4ED8]" />
            <CardTitle className="text-base">
              Immutable Audit Log ({auditLogs.length})
            </CardTitle>
          </div>
          <Input
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g., PAYMENT, EXAM)..."
            className="sm:w-72"
          />
        </CardHeader>
        <CardContent>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-[#475569]">No audit entries found.</p>
          ) : (
            <div className="max-h-96 overflow-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1F5F9] text-[#475569]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Timestamp</th>
                    <th className="px-3 py-2 font-semibold">Actor</th>
                    <th className="px-3 py-2 font-semibold">Action</th>
                    <th className="px-3 py-2 font-semibold">Reason / Entity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap px-3 py-2 text-[#475569]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#0B1F3A]">
                        {log.actor ? `${log.actor.name} (${log.actor.role})` : "System"}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-[#1D4ED8]">
                        {log.action}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {log.reason || `${log.entityType}:${log.entityId.slice(0, 8)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
