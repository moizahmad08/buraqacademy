"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface QueueUpload {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

interface QueuePayment {
  id: string;
  amountPkr: number;
  transactionRef: string | null;
  status: string;
  decisionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    studentCode: string;
    user: {
      id: string;
      name: string;
      email: string;
      phoneE164: string;
      accountStatus: string;
    };
  };
  enrollment: {
    id: string;
    status: string;
    course: {
      id: string;
      title: string;
      feePkr: number;
      isDemoPlaceholder: boolean;
    };
  };
  paymentUploads: QueueUpload[];
  receipt: {
    receiptNumber: string;
    issuedAt: string;
  } | null;
}

const STATUS_TABS = [
  { key: "PENDING_APPROVAL", label: "Pending Approval" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "WAIVED", label: "Waived" },
  { key: "ALL", label: "All" },
] as const;

export function PaymentApprovalQueue() {
  const [statusFilter, setStatusFilter] = useState<string>("PENDING_APPROVAL");
  const [payments, setPayments] = useState<QueuePayment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadQueue = useCallback(async (status: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/payments?status=${encodeURIComponent(status)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load payment queue.");
        setPayments([]);
        return;
      }
      const list: QueuePayment[] = data.payments || [];
      setPayments(list);
      setSelectedId((prev) =>
        prev && list.some((p) => p.id === prev) ? prev : (list[0]?.id ?? null)
      );
    } catch {
      setError("Network error while loading payment queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(statusFilter);
  }, [statusFilter, loadQueue]);

  const selected = payments.find((p) => p.id === selectedId) ?? null;
  const latestUpload = selected?.paymentUploads[0] ?? null;

  async function submitDecision(decision: "APPROVE" | "REJECT" | "WAIVE") {
    if (!selected) return;
    setError(null);
    setNotice(null);

    if ((decision === "REJECT" || decision === "WAIVE") && reason.trim().length < 3) {
      setError(
        decision === "REJECT"
          ? "Please enter a clear rejection reason for the student."
          : "Please enter a recorded reason for granting an admin waiver."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/payments/${selected.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reason: reason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to process decision.");
        return;
      }
      setNotice(data.message || "Decision recorded.");
      setReason("");
      await loadQueue(statusFilter);
    } catch {
      setError("Network error while recording decision.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setNotice(null);
                setError(null);
                setStatusFilter(tab.key);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? "bg-[#0B1F3A] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => loadQueue(statusFilter)}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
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
          className="flex items-start gap-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-sm text-[#065F46]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Split View */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Queue List */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-[#E2E8F0] pb-3">
            <CardTitle className="text-base">
              Payments ({payments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-4">
                <div className="h-16 animate-pulse rounded-lg bg-[#F1F5F9]" />
                <div className="h-16 animate-pulse rounded-lg bg-[#F1F5F9]" />
              </div>
            ) : payments.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#475569]">
                No payments in this queue.
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {payments.map((payment) => {
                  const isActive = payment.id === selectedId;
                  return (
                    <li key={payment.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(payment.id);
                          setReason("");
                          setError(null);
                        }}
                        className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#DBEAFE]/50 border-l-4 border-[#1D4ED8]"
                            : "hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B1F3A]">
                            {payment.student.user.name}
                          </span>
                          <Badge
                            variant={
                              payment.status === "APPROVED" ||
                              payment.status === "WAIVED"
                                ? "success"
                                : payment.status === "REJECTED"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {payment.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-[#475569]">
                          {payment.student.user.phoneE164} •{" "}
                          {payment.enrollment.course.title}
                        </p>
                        {payment.receipt && (
                          <p className="mt-1 font-mono text-[11px] font-semibold text-[#065F46]">
                            Receipt: {payment.receipt.receiptNumber}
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

        {/* Right: Student Details & Private Receipt Viewer */}
        <Card className="lg:col-span-7">
          {!selected ? (
            <CardContent className="p-10 text-center text-sm text-[#475569]">
              Select a payment from the list to inspect the student details and
              private receipt.
            </CardContent>
          ) : (
            <>
              <CardHeader className="border-b border-[#E2E8F0] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-xl">
                      {selected.student.user.name}
                    </CardTitle>
                    <p className="mt-1 text-xs text-[#475569]">
                      {selected.student.studentCode} •{" "}
                      {selected.student.user.phoneE164} •{" "}
                      {selected.student.user.email}
                    </p>
                  </div>
                  {selected.receipt && (
                    <Badge variant="success">
                      {selected.receipt.receiptNumber}
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                <dl className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[#475569]">Course</dt>
                    <dd className="font-semibold text-[#0B1F3A]">
                      {selected.enrollment.course.title}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">Amount</dt>
                    <dd className="font-semibold text-[#0B1F3A]">
                      {selected.enrollment.course.isDemoPlaceholder
                        ? "[DEMO] Fee TBD"
                        : `PKR ${selected.amountPkr.toLocaleString()}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">
                      Transaction Ref (Student Entered)
                    </dt>
                    <dd className="font-mono text-xs font-semibold text-[#0F172A]">
                      {selected.transactionRef || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#475569]">Uploads</dt>
                    <dd className="font-semibold text-[#0F172A]">
                      {selected.paymentUploads.length} file(s)
                    </dd>
                  </div>
                </dl>

                {/* Private Receipt Viewer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#0B1F3A]">
                      Private Receipt Preview
                    </h4>
                    {latestUpload && (
                      <a
                        href={`/api/admin/payments/receipts/${latestUpload.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Open Full File
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {!latestUpload ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-sm text-[#475569]">
                      No receipt uploaded yet. You may still grant an Admin
                      Waiver with a recorded reason below.
                    </div>
                  ) : latestUpload.mimeType === "application/pdf" ? (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                      <div className="flex items-center gap-3">
                        <FileText className="h-8 w-8 text-[#DC2626]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#0B1F3A]">
                            {latestUpload.originalFilename}
                          </p>
                          <p className="text-xs text-[#475569]">
                            PDF •{" "}
                            {Math.round(latestUpload.fileSizeBytes / 1024)} KB
                          </p>
                        </div>
                        <a
                          href={`/api/admin/payments/receipts/${latestUpload.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132E52]"
                        >
                          View PDF
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/admin/payments/receipts/${latestUpload.id}`}
                        alt={`Payment receipt uploaded by ${selected.student.user.name}`}
                        className="max-h-96 w-full object-contain bg-white"
                      />
                    </div>
                  )}
                </div>

                {/* Decision Controls */}
                {selected.status !== "APPROVED" &&
                  selected.status !== "WAIVED" && (
                    <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                      <div>
                        <label
                          htmlFor="decisionReason"
                          className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                        >
                          Decision Note / Reason (Required for Reject or Waiver)
                        </label>
                        <textarea
                          id="decisionReason"
                          rows={2}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g., Blurry receipt image — please re-upload, OR Fee waived per scholarship approval."
                          disabled={submitting}
                          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]/30"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        <Button
                          type="button"
                          variant="primary"
                          onClick={() => submitDecision("APPROVE")}
                          disabled={submitting || !latestUpload}
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Approve &amp; Unlock Portal
                        </Button>

                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => submitDecision("REJECT")}
                          disabled={submitting}
                        >
                          <XCircle className="h-4 w-4" />
                          Reject with Reason
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => submitDecision("WAIVE")}
                          disabled={submitting}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Grant Admin Waiver
                        </Button>
                      </div>
                    </div>
                  )}
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
