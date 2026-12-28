"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ReceiptUploadFormProps {
  courseSlug?: string;
  isResubmission?: boolean;
}

export function ReceiptUploadForm({
  courseSlug,
  isResubmission = false,
}: ReceiptUploadFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    setSuccess(null);
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError("File is larger than 10 MB. Please upload a smaller photo or PDF.");
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!file) {
      setError("Please select a receipt photo (JPG, PNG, WebP) or PDF first.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (transactionRef.trim()) {
        formData.append("transactionRef", transactionRef.trim());
      }
      if (courseSlug) {
        formData.append("courseSlug", courseSlug);
      }

      const res = await fetch("/api/payments/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not upload receipt. Please try again.");
        return;
      }

      setSuccess(
        data.message ||
          "Receipt uploaded! Your account is now Pending Approval."
      );
      setFile(null);
      setTransactionRef("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      router.refresh();
    } catch {
      setError("Network error while uploading. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-sm text-[#065F46]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="transactionRef"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Transaction Reference / TID{" "}
          <span className="font-normal text-[#475569]">(Optional)</span>
        </label>
        <Input
          id="transactionRef"
          name="transactionRef"
          type="text"
          placeholder="e.g., TID-9482710 or Bank Ref #"
          value={transactionRef}
          onChange={(e) => setTransactionRef(e.target.value)}
          disabled={isSubmitting}
          maxLength={120}
        />
      </div>

      <div>
        <label
          htmlFor="receiptFile"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          {isResubmission
            ? "Upload Corrected Receipt (Photo or PDF)"
            : "Upload Payment Receipt (Photo or PDF)"}
        </label>
        <div className="rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center transition-colors hover:border-[#1D4ED8]">
          <FileUp className="mx-auto h-7 w-7 text-[#1D4ED8]" />
          <p className="mt-2 text-sm font-medium text-[#0B1F3A]">
            {file ? file.name : "Choose a receipt photo or PDF"}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Accepted: JPG, PNG, WebP, or PDF (Max 10 MB)
          </p>
          <input
            ref={fileInputRef}
            id="receiptFile"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileChange}
            disabled={isSubmitting}
            className="mt-3 block w-full cursor-pointer text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#132E52]"
          />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-[#F1F5F9] p-3 text-xs text-[#475569]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
        <span>
          Your receipt is stored privately and visible only to authorized Buraq
          Academy admin and finance staff.
        </span>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={isSubmitting || !file}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Uploading receipt...
          </>
        ) : isResubmission ? (
          "Upload Corrected Receipt for Review"
        ) : (
          "Submit Receipt for Admin Approval"
        )}
      </Button>
    </form>
  );
}
