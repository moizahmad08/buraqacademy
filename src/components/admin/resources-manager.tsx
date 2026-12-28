"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  FileUp,
  Loader2,
  Radio,
  RefreshCw,
  Trash2,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CourseOption {
  id: string;
  title: string;
}

interface ResourceRow {
  id: string;
  title: string;
  description: string | null;
  resourceType: "NOTE_PDF" | "RECORDED_LECTURE" | "LIVE_CLASS_LINK";
  r2ObjectKey: string | null;
  externalUrl: string | null;
  scheduledAt: string | null;
  isPublicFree: boolean;
  createdAt: string;
  course: { id: string; title: string } | null;
}

export function ResourcesManager() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form state
  const [resourceType, setResourceType] = useState<
    "NOTE_PDF" | "RECORDED_LECTURE" | "LIVE_CLASS_LINK"
  >("NOTE_PDF");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [isPublicFree, setIsPublicFree] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/resources", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setResources(d.resources || []);
        setCourses(d.courses || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (resourceType === "NOTE_PDF" && !pdfFile && !externalUrl.trim()) {
      setError("Please upload a PDF file or enter a PDF link.");
      return;
    }
    if (resourceType !== "NOTE_PDF" && !externalUrl.trim()) {
      setError("Please enter a valid video or live-class URL.");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("resourceType", resourceType);
      formData.append("isPublicFree", String(isPublicFree));
      if (courseId) formData.append("courseId", courseId);
      if (externalUrl.trim()) formData.append("externalUrl", externalUrl.trim());
      if (scheduledAt) formData.append("scheduledAt", scheduledAt);
      if (pdfFile && resourceType === "NOTE_PDF") {
        formData.append("file", pdfFile);
      }

      const res = await fetch("/api/admin/resources", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to publish resource.");
        return;
      }

      setNotice(data.message || "Published successfully.");
      setTitle("");
      setDescription("");
      setExternalUrl("");
      setScheduledAt("");
      setPdfFile(null);
      setIsPublicFree(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadData();
    } catch {
      setError("Network error while publishing resource.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/resources/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete resource.");
      return;
    }
    setNotice(data.message);
    await loadData();
  }

  return (
    <div className="space-y-6">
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload / Add Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">
              Upload Notes, Lecture or Live Class
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-4">
              {/* Type Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "NOTE_PDF", label: "PDF Notes", icon: BookOpen },
                  { key: "RECORDED_LECTURE", label: "Lecture", icon: Video },
                  { key: "LIVE_CLASS_LINK", label: "Live Class", icon: Radio },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() =>
                      setResourceType(
                        t.key as
                          | "NOTE_PDF"
                          | "RECORDED_LECTURE"
                          | "LIVE_CLASS_LINK"
                      )
                    }
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      resourceType === t.key
                        ? "border-[#0B1F3A] bg-[#0B1F3A] text-white"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    <t.icon className="h-4 w-4" />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    resourceType === "NOTE_PDF"
                      ? "e.g., Pedagogy Chapter 1 High-Yield Notes"
                      : resourceType === "RECORDED_LECTURE"
                        ? "e.g., Bloom's Taxonomy Video Lecture"
                        : "e.g., Friday Live Q&A Session (Zoom)"
                  }
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Target Course (Access Control)
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                >
                  <option value="">All Approved Students</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {resourceType === "NOTE_PDF" && (
                <div className="rounded-xl border-2 border-dashed border-[#1D4ED8]/40 bg-[#DBEAFE]/20 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                    <FileUp className="h-4 w-4 text-[#1D4ED8]" />
                    <span>Upload PDF Notes File (Max 25 MB)</span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-3.5 py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <p className="text-[11px] text-[#475569]">
                    Stored privately and accessible only to enrolled, approved
                    students.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {resourceType === "NOTE_PDF"
                    ? "Or External PDF Link (Optional if file uploaded)"
                    : resourceType === "RECORDED_LECTURE"
                      ? "Recorded Video URL (YouTube / Vimeo / Drive)"
                      : "Live Class Meeting Link (Zoom / Google Meet)"}
                </label>
                <Input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                  required={resourceType !== "NOTE_PDF"}
                />
              </div>

              {resourceType === "LIVE_CLASS_LINK" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Scheduled Date &amp; Time (Optional)
                  </label>
                  <Input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Short Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Topics covered or instructions for students..."
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublicFree}
                  onChange={(e) => setIsPublicFree(e.target.checked)}
                  className="accent-[#0B1F3A]"
                />
                Mark as Free Resource (visible to all students)
              </label>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  "Publish to Student Portal"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Published Resources List */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              Published Notes &amp; Lectures ({resources.length})
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="h-24 animate-pulse rounded-xl bg-[#F1F5F9]" />
            ) : resources.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No notes or lectures uploaded yet. Use the form on the left to
                upload PDF notes, recorded lectures, or live-class links.
              </p>
            ) : (
              resources.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          res.resourceType === "LIVE_CLASS_LINK"
                            ? "danger"
                            : res.resourceType === "RECORDED_LECTURE"
                              ? "blue"
                              : "gold"
                        }
                      >
                        {res.resourceType.replace(/_/g, " ")}
                      </Badge>
                      <span className="text-xs text-[#475569]">
                        {res.course?.title || "All Courses"}
                      </span>
                      {res.isPublicFree && (
                        <Badge variant="success">Free</Badge>
                      )}
                    </div>
                    <p className="font-bold text-[#0B1F3A]">{res.title}</p>
                    {res.description && (
                      <p className="text-xs text-[#475569]">
                        {res.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      {res.r2ObjectKey && (
                        <a
                          href={`/api/student/resources/${res.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Preview Uploaded PDF
                        </a>
                      )}
                      {res.externalUrl && (
                        <a
                          href={res.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open Link
                        </a>
                      )}
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(res.id)}
                    aria-label={`Delete ${res.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
