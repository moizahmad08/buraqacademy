"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StudentRow {
  userId: string;
  name: string;
  email: string;
  phoneE164: string;
  accountStatus: string;
  isSuspicious: boolean;
  suspiciousReason: string | null;
  studentCode: string | null;
  activeSession: {
    id: string;
    deviceType: string;
    ipAddress: string | null;
    createdAt: string;
  } | null;
  activeExamAttempt: {
    id: string;
    lastHeartbeatAt: string;
    deadlineAt: string;
  } | null;
}

interface LoginLogRow {
  id: string;
  identifierUsed: string;
  outcome: string;
  deviceType: string;
  ipAddress: string | null;
  approxLocation: string | null;
  flaggedAnomaly: boolean;
  createdAt: string;
}

const FILTERS = [
  { key: "SUSPICIOUS", label: "Suspicious Accounts" },
  { key: "ALL", label: "All Students" },
  { key: "ACTIVE", label: "Active" },
  { key: "SUSPENDED", label: "Suspended" },
  { key: "PENDING", label: "Pending" },
] as const;

export function StudentSecurityConsole() {
  const [filter, setFilter] = useState<string>("SUSPICIOUS");
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LoginLogRow[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const loadStudents = useCallback(async (activeFilter: string, q: string) => {
    setLoadingList(true);
    setError(null);
    try {
      const params = new URLSearchParams({ filter: activeFilter });
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/admin/students?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load students.");
        setStudents([]);
        return;
      }
      const list: StudentRow[] = data.students || [];
      setStudents(list);
      setSelectedId((prev) =>
        prev && list.some((s) => s.userId === prev)
          ? prev
          : (list[0]?.userId ?? null)
      );
    } catch {
      setError("Network error while loading students.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadLogs = useCallback(async (userId: string | null) => {
    if (!userId) {
      setLogs([]);
      return;
    }
    setLoadingLogs(true);
    try {
      const res = await fetch(`/api/admin/students/${userId}/logs`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setLogs(data.logs || []);
      }
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    loadStudents(filter, search);
  }, [filter, search, loadStudents]);

  useEffect(() => {
    loadLogs(selectedId);
  }, [selectedId, loadLogs]);

  const selected = students.find((s) => s.userId === selectedId) ?? null;

  async function runAction(
    action:
      | "END_SESSIONS"
      | "CLEAR_EXAM_LOCK"
      | "SUSPEND"
      | "UNSUSPEND"
      | "RESET_PASSWORD"
      | "CLEAR_SUSPICIOUS_FLAG"
  ) {
    if (!selected) return;
    setError(null);
    setNotice(null);
    setTempPassword(null);

    const needsReason =
      action === "SUSPEND" ||
      action === "UNSUSPEND" ||
      action === "RESET_PASSWORD" ||
      action === "CLEAR_SUSPICIOUS_FLAG";

    if (needsReason && reason.trim().length < 3) {
      setError("Please enter an audit reason (at least 3 characters) first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/students/${selected.userId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: reason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }
      setNotice(data.message || "Action completed.");
      if (data.temporaryPassword) {
        setTempPassword(data.temporaryPassword);
      }
      setReason("");
      await loadStudents(filter, search);
      await loadLogs(selected.userId);
    } catch {
      setError("Network error while performing action.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setFilter(tab.key);
                setNotice(null);
                setTempPassword(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.key
                  ? "bg-[#0B1F3A] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, ID..."
              className="pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadStudents(filter, search)}
            disabled={loadingList}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-sm text-[#065F46]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          {tempPassword && (
            <div className="rounded-md bg-white px-3 py-2 font-mono text-sm font-bold text-[#0B1F3A] border border-[#A7F3D0]">
              One-Time Temporary Password: {tempPassword}
            </div>
          )}
        </div>
      )}

      {/* Split View */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-[#E2E8F0] pb-3">
            <CardTitle className="text-base">
              Students ({students.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingList ? (
              <div className="space-y-3 p-4">
                <div className="h-16 animate-pulse rounded-lg bg-[#F1F5F9]" />
                <div className="h-16 animate-pulse rounded-lg bg-[#F1F5F9]" />
              </div>
            ) : students.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#475569]">
                No students match this filter.
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {students.map((stu) => {
                  const active = stu.userId === selectedId;
                  return (
                    <li key={stu.userId}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(stu.userId);
                          setTempPassword(null);
                          setError(null);
                        }}
                        className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-[#DBEAFE]/50 border-l-4 border-[#1D4ED8]"
                            : "hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B1F3A]">
                            {stu.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {stu.isSuspicious && (
                              <Badge variant="danger">Suspicious</Badge>
                            )}
                            <Badge
                              variant={
                                stu.accountStatus === "ACTIVE"
                                  ? "success"
                                  : stu.accountStatus === "SUSPENDED"
                                    ? "danger"
                                    : "warning"
                              }
                            >
                              {stu.accountStatus.replace("_", " ")}
                            </Badge>
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-[#475569]">
                          {stu.phoneE164} • {stu.studentCode || "No ID"}
                        </p>
                        {stu.suspiciousReason && (
                          <p className="mt-1 line-clamp-1 text-xs font-medium text-[#991B1B]">
                            Flag: {stu.suspiciousReason}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          {!selected ? (
            <CardContent className="p-10 text-center text-sm text-[#475569]">
              Select a student to inspect login history, active sessions, and
              account-protection controls.
            </CardContent>
          ) : (
            <>
              <CardHeader className="border-b border-[#E2E8F0] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-xl">{selected.name}</CardTitle>
                    <p className="mt-1 text-xs text-[#475569]">
                      {selected.studentCode} • {selected.phoneE164} •{" "}
                      {selected.email}
                    </p>
                  </div>
                  <Badge
                    variant={
                      selected.accountStatus === "ACTIVE"
                        ? "success"
                        : selected.accountStatus === "SUSPENDED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {selected.accountStatus.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                {selected.isSuspicious && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-bold">Flagged for Admin Review</p>
                      <p className="mt-0.5 text-xs">
                        {selected.suspiciousReason ||
                          "Unusual login or session switching activity detected."}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[#475569]">Active Session</p>
                    <p className="mt-0.5 font-semibold text-[#0B1F3A]">
                      {selected.activeSession
                        ? `${selected.activeSession.deviceType} (${selected.activeSession.ipAddress || "IP hidden"})`
                        : "No active session"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#475569]">Running Exam Lock</p>
                    <p className="mt-0.5 font-semibold text-[#0B1F3A]">
                      {selected.activeExamAttempt
                        ? "Active exam in progress"
                        : "None"}
                    </p>
                  </div>
                </div>

                {/* Audited Admin Actions */}
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <div>
                    <label
                      htmlFor="auditReason"
                      className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                    >
                      Audit Reason (Required for Suspend, Unsuspend, Reset
                      Password, Dismiss Flag)
                    </label>
                    <Input
                      id="auditReason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g., Confirmed account sharing across 3 cities, OR Student requested password reset."
                      disabled={submitting}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => runAction("END_SESSIONS")}
                      disabled={submitting}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      End Sessions
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => runAction("CLEAR_EXAM_LOCK")}
                      disabled={submitting}
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Clear Exam Lock
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => runAction("RESET_PASSWORD")}
                      disabled={submitting}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Issue Temp Password
                    </Button>

                    {selected.accountStatus === "SUSPENDED" ? (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => runAction("UNSUSPEND")}
                        disabled={submitting}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Unsuspend Account
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => runAction("SUSPEND")}
                        disabled={submitting}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Suspend Account
                      </Button>
                    )}

                    {selected.isSuspicious && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => runAction("CLEAR_SUSPICIOUS_FLAG")}
                        disabled={submitting}
                      >
                        Dismiss Flag
                      </Button>
                    )}
                  </div>
                </div>

                {/* Login Logs Table */}
                <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#0B1F3A]">
                      Recent Login History
                    </h4>
                    {loadingLogs && (
                      <Loader2 className="h-4 w-4 animate-spin text-[#475569]" />
                    )}
                  </div>

                  {logs.length === 0 ? (
                    <p className="text-xs text-[#475569]">
                      No login events recorded yet.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-auto rounded-lg border border-[#E2E8F0]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F1F5F9] text-[#475569]">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Time</th>
                            <th className="px-3 py-2 font-semibold">Outcome</th>
                            <th className="px-3 py-2 font-semibold">Device</th>
                            <th className="px-3 py-2 font-semibold">
                              IP / Location
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] bg-white">
                          {logs.map((log) => (
                            <tr
                              key={log.id}
                              className={log.flaggedAnomaly ? "bg-[#FEF2F2]" : ""}
                            >
                              <td className="whitespace-nowrap px-3 py-2 text-[#475569]">
                                {new Date(log.createdAt).toLocaleString()}
                              </td>
                              <td className="px-3 py-2 font-semibold text-[#0B1F3A]">
                                {log.outcome.replace(/_/g, " ")}
                              </td>
                              <td className="px-3 py-2 text-[#475569]">
                                {log.deviceType}
                              </td>
                              <td className="px-3 py-2 text-[#475569]">
                                {log.ipAddress || "—"}
                                {log.approxLocation
                                  ? ` (${log.approxLocation})`
                                  : ""}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
