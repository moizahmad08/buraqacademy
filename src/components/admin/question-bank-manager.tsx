"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resolveTextDirection, type TextDirectionValue } from "@/lib/rtl";
import { SAMPLE_QUESTION_CSV_TEMPLATE } from "@/lib/question-csv";

interface SubjectRow {
  id: string;
  name: string;
  code: string;
  defaultDirection: TextDirectionValue;
  topics: { id: string; name: string }[];
  _count: { questions: number };
}

interface QuestionOptionRow {
  id?: string;
  optionLabel: string;
  optionText: string;
  isCorrect: boolean;
}

interface QuestionRow {
  id: string;
  stemText: string;
  textDirection: TextDirectionValue;
  languageCode: "en" | "ur" | "ar" | "mixed";
  explanation: string | null;
  sourceReference: string | null;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  reviewStatus: "DRAFT" | "IN_REVIEW" | "APPROVED" | "ARCHIVED";
  subject: { id: string; name: string; code: string };
  topic: { id: string; name: string } | null;
  options: QuestionOptionRow[];
  createdBy: { name: string };
  approvedBy: { name: string } | null;
}

const DEFAULT_OPTIONS: QuestionOptionRow[] = [
  { optionLabel: "A", optionText: "", isCorrect: true },
  { optionLabel: "B", optionText: "", isCorrect: false },
  { optionLabel: "C", optionText: "", isCorrect: false },
  { optionLabel: "D", optionText: "", isCorrect: false },
];

export function QuestionBankManager() {
  const [activeTab, setActiveTab] = useState<"browse" | "editor" | "import">(
    "browse"
  );
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [stemText, setStemText] = useState("");
  const [textDirection, setTextDirection] =
    useState<TextDirectionValue>("AUTO");
  const [languageCode, setLanguageCode] = useState<"en" | "ur" | "ar" | "mixed">(
    "en"
  );
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    "MEDIUM"
  );
  const [explanation, setExplanation] = useState("");
  const [sourceReference, setSourceReference] = useState("");
  const [options, setOptions] = useState<QuestionOptionRow[]>(DEFAULT_OPTIONS);
  const [saving, setSaving] = useState(false);

  // Subject quick-add + CSV import state
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");
  const [newSubjectDir, setNewSubjectDir] = useState<"LTR" | "RTL">("LTR");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importAutoApprove, setImportAutoApprove] = useState(true);
  const [importDefaultSubjectId, setImportDefaultSubjectId] = useState("");
  const [importErrors, setImportErrors] = useState<
    { rowNumber: number; message: string }[]
  >([]);

  const loadSubjects = useCallback(async () => {
    const res = await fetch("/api/admin/subjects", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const list: SubjectRow[] = data.subjects || [];
      setSubjects(list);
      setSubjectId((prev) => prev || list[0]?.id || "");
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (subjectFilter) params.set("subjectId", subjectFilter);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/admin/questions?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load questions.");
        return;
      }
      setQuestions(data.questions || []);
    } catch {
      setError("Network error while loading questions.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, subjectFilter, search]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  function resetEditor() {
    setEditingId(null);
    setStemText("");
    setTextDirection("AUTO");
    setLanguageCode("en");
    setDifficulty("MEDIUM");
    setExplanation("");
    setSourceReference("");
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })));
  }

  function startEdit(q: QuestionRow) {
    setEditingId(q.id);
    setSubjectId(q.subject.id);
    setStemText(q.stemText);
    setTextDirection(q.textDirection);
    setLanguageCode(q.languageCode);
    setDifficulty(q.difficulty);
    setExplanation(q.explanation || "");
    setSourceReference(q.sourceReference || "");
    setOptions(
      q.options.map((o) => ({
        optionLabel: o.optionLabel,
        optionText: o.optionText,
        isCorrect: o.isCorrect,
      }))
    );
    setActiveTab("editor");
    setNotice(null);
    setError(null);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/questions/${editingId}`
        : "/api/admin/questions";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          stemText,
          textDirection,
          languageCode,
          difficulty,
          explanation,
          sourceReference,
          options,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save question.");
        return;
      }

      setNotice(
        editingId
          ? "Question updated (approved questions return to In Review until re-approved)."
          : "Question saved as Draft."
      );
      resetEditor();
      setActiveTab("browse");
      await loadQuestions();
    } catch {
      setError("Network error while saving question.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReviewAction(
    questionId: string,
    action: "SUBMIT_REVIEW" | "APPROVE" | "RETURN_DRAFT" | "ARCHIVE"
  ) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/questions/${questionId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Review transition failed.");
      return;
    }
    setNotice(data.message);
    await loadQuestions();
  }

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const res = await fetch("/api/admin/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newSubjectName,
        code: newSubjectCode,
        defaultDirection: newSubjectDir,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create subject.");
      return;
    }
    setNotice(`Subject "${data.subject.name}" (${data.subject.code}) created.`);
    setNewSubjectName("");
    setNewSubjectCode("");
    await loadSubjects();
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvFile) return;
    setError(null);
    setNotice(null);
    setImportErrors([]);
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", csvFile);
      formData.append("autoApprove", String(importAutoApprove));
      if (importDefaultSubjectId) {
        formData.append("defaultSubjectId", importDefaultSubjectId);
      }
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.rowErrors) setImportErrors(data.rowErrors);
      if (!res.ok) {
        setError(data.error || "CSV import failed.");
        return;
      }
      setNotice(data.message);
      setCsvFile(null);
      await loadQuestions();
    } finally {
      setSaving(false);
    }
  }

  function downloadCsvTemplate() {
    const blob = new Blob(["\uFEFF" + SAMPLE_QUESTION_CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "buraq-questions-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const previewDir = resolveTextDirection(textDirection, stemText);

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "browse", label: `Browse & Review (${questions.length})` },
          {
            key: "editor",
            label: editingId ? "Edit Question" : "+ Add Question",
          },
          { key: "import", label: "Subjects & AI PDF/Word/CSV Import" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key as "browse" | "editor" | "import");
              setError(null);
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.key
                ? "bg-[#0B1F3A] text-white"
                : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
            }`}
          >
            {tab.label}
          </button>
        ))}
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

      {/* TAB 1: BROWSE & REVIEW */}
      {activeTab === "browse" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["ALL", "DRAFT", "IN_REVIEW", "APPROVED", "ARCHIVED"].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      statusFilter === st
                        ? "bg-[#1D4ED8] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#475569]"
                    }`}
                  >
                    {st.replace("_", " ")}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="min-h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A]"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>

              <div className="relative w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search stem or source..."
                  className="min-h-10 pl-9 text-xs"
                />
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadQuestions}
                disabled={loading}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-28 animate-pulse rounded-xl bg-[#F1F5F9]" />
              <div className="h-28 animate-pulse rounded-xl bg-[#F1F5F9]" />
            </div>
          ) : questions.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center text-sm text-[#475569]">
                No questions found. Add a question or import a UTF-8 CSV batch.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {questions.map((q) => {
                const dir = resolveTextDirection(q.textDirection, q.stemText);
                return (
                  <Card key={q.id}>
                    <CardContent className="space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="blue">
                            {q.subject.code} • {q.subject.name}
                          </Badge>
                          <Badge
                            variant={
                              q.reviewStatus === "APPROVED"
                                ? "success"
                                : q.reviewStatus === "IN_REVIEW"
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {q.reviewStatus.replace("_", " ")}
                          </Badge>
                          <Badge variant="neutral">{q.difficulty}</Badge>
                          {dir === "rtl" && (
                            <Badge variant="gold">RTL ({q.languageCode})</Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(q)}
                          >
                            Edit
                          </Button>
                          {q.reviewStatus === "DRAFT" && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleReviewAction(q.id, "SUBMIT_REVIEW")
                              }
                            >
                              Submit for Review
                            </Button>
                          )}
                          {(q.reviewStatus === "DRAFT" ||
                            q.reviewStatus === "IN_REVIEW") && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                handleReviewAction(q.id, "APPROVE")
                              }
                            >
                              Approve for Exams
                            </Button>
                          )}
                          {q.reviewStatus === "APPROVED" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleReviewAction(q.id, "ARCHIVE")
                              }
                            >
                              Archive
                            </Button>
                          )}
                        </div>
                      </div>

                      <div
                        dir={dir}
                        className={
                          dir === "rtl"
                            ? "rtl-content text-base font-semibold text-[#0B1F3A]"
                            : "text-base font-semibold text-[#0B1F3A]"
                        }
                      >
                        {q.stemText}
                      </div>

                      <div
                        dir={dir}
                        className="grid gap-2 sm:grid-cols-2"
                      >
                        {q.options.map((opt) => (
                          <div
                            key={opt.optionLabel}
                            className={`rounded-lg border px-3 py-2 text-sm ${
                              opt.isCorrect
                                ? "border-[#059669] bg-[#ECFDF5] font-semibold text-[#065F46]"
                                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                            } ${dir === "rtl" ? "rtl-content" : ""}`}
                          >
                            ({opt.optionLabel}) {opt.optionText}
                          </div>
                        ))}
                      </div>

                      {(q.explanation || q.sourceReference) && (
                        <div className="border-t border-[#E2E8F0] pt-2.5 text-xs text-[#475569] space-y-1">
                          {q.explanation && (
                            <p dir={dir} className={dir === "rtl" ? "rtl-content" : ""}>
                              <strong>Explanation:</strong> {q.explanation}
                            </p>
                          )}
                          {q.sourceReference && (
                            <p>
                              <strong>Source:</strong> {q.sourceReference}
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUESTION EDITOR + LIVE RTL PREVIEW */}
      {activeTab === "editor" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>
                {editingId ? "Edit Question" : "Create New Question"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveQuestion} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Subject
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      required
                      className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                    >
                      <option value="">Select subject...</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Difficulty
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(
                          e.target.value as "EASY" | "MEDIUM" | "HARD"
                        )
                      }
                      className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Text Direction
                    </label>
                    <select
                      value={textDirection}
                      onChange={(e) =>
                        setTextDirection(e.target.value as TextDirectionValue)
                      }
                      className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                    >
                      <option value="AUTO">Auto (Detect Urdu/Arabic RTL)</option>
                      <option value="LTR">Left-to-Right (English)</option>
                      <option value="RTL">Right-to-Left (Urdu / Arabic)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Language
                    </label>
                    <select
                      value={languageCode}
                      onChange={(e) =>
                        setLanguageCode(
                          e.target.value as "en" | "ur" | "ar" | "mixed"
                        )
                      }
                      className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                    >
                      <option value="en">English (en)</option>
                      <option value="ur">Urdu (ur)</option>
                      <option value="ar">Arabic (ar)</option>
                      <option value="mixed">Mixed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Question Stem
                  </label>
                  <textarea
                    rows={3}
                    dir={previewDir}
                    value={stemText}
                    onChange={(e) => setStemText(e.target.value)}
                    placeholder="Enter question in English, Urdu (اردو), or Arabic (العربية)..."
                    required
                    className={`w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm ${
                      previewDir === "rtl" ? "rtl-content" : ""
                    }`}
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold">
                    Options (Select the single correct answer)
                  </p>
                  {options.map((opt, idx) => (
                    <div key={opt.optionLabel} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={opt.isCorrect}
                        onChange={() =>
                          setOptions((prev) =>
                            prev.map((o, i) => ({ ...o, isCorrect: i === idx }))
                          )
                        }
                        aria-label={`Mark option ${opt.optionLabel} as correct`}
                        className="h-4 w-4 accent-[#059669]"
                      />
                      <span className="w-6 text-xs font-bold text-[#0B1F3A]">
                        ({opt.optionLabel})
                      </span>
                      <Input
                        dir={previewDir}
                        value={opt.optionText}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((o, i) =>
                              i === idx
                                ? { ...o, optionText: e.target.value }
                                : o
                            )
                          )
                        }
                        placeholder={`Option ${opt.optionLabel}`}
                        required
                        className={previewDir === "rtl" ? "rtl-content" : ""}
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Explanation (shown only after exam review release)
                  </label>
                  <textarea
                    rows={2}
                    dir={previewDir}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Why is the correct option right?"
                    className={`w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm ${
                      previewDir === "rtl" ? "rtl-content" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Source Reference
                  </label>
                  <Input
                    value={sourceReference}
                    onChange={(e) => setSourceReference(e.target.value)}
                    placeholder="e.g., KP Textbook Grade 8 Science, Chapter 3"
                  />
                </div>

                <div className="flex gap-2.5">
                  <Button type="submit" variant="primary" disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingId ? "Update Question" : "Save Draft Question"}
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetEditor}
                    >
                      Cancel Edit
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Live CBT Preview Card */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  Live CBT Student Preview
                </CardTitle>
                <Badge variant={previewDir === "rtl" ? "gold" : "blue"}>
                  {previewDir.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                dir={previewDir}
                className={`min-h-20 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-base font-semibold text-[#0B1F3A] ${
                  previewDir === "rtl" ? "rtl-content text-lg" : ""
                }`}
              >
                {stemText.trim() ||
                  "Type a question on the left to preview English LTR or Urdu/Arabic RTL rendering..."}
              </div>
              <div dir={previewDir} className="space-y-2">
                {options.map((opt) => (
                  <div
                    key={opt.optionLabel}
                    className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                      opt.isCorrect
                        ? "border-[#059669] bg-[#ECFDF5] font-semibold text-[#065F46]"
                        : "border-[#E2E8F0] bg-white text-[#475569]"
                    } ${previewDir === "rtl" ? "rtl-content" : ""}`}
                  >
                    ({opt.optionLabel}) {opt.optionText || "..."}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: SUBJECTS & BULK CSV IMPORT */}
      {activeTab === "import" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#1D4ED8]" />
                <CardTitle className="text-base">Add Subject</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateSubject} className="space-y-3">
                <Input
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Subject Name (e.g., Urdu, Pedagogy, Islamiat)"
                  required
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    value={newSubjectCode}
                    onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())}
                    placeholder="Code (e.g., URDU)"
                    required
                  />
                  <select
                    value={newSubjectDir}
                    onChange={(e) =>
                      setNewSubjectDir(e.target.value as "LTR" | "RTL")
                    }
                    className="min-h-11 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                  >
                    <option value="LTR">Default LTR</option>
                    <option value="RTL">Default RTL (Urdu/Arabic)</option>
                  </select>
                </div>
                <Button type="submit" variant="primary" size="sm">
                  <Plus className="h-4 w-4" />
                  Create Subject
                </Button>
              </form>

              <div className="border-t border-[#E2E8F0] pt-3">
                <p className="mb-2 text-xs font-semibold text-[#475569]">
                  Existing Subjects ({subjects.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => (
                    <Badge key={s.id} variant="neutral">
                      {s.code} • {s.name} ({s._count.questions})
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-[#1D4ED8]" />
                  <CardTitle className="text-base">
                    AI Import: PDF, Word (.docx) &amp; CSV (Grok AI)
                  </CardTitle>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadCsvTemplate}
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV Template
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleBulkImport} className="space-y-3">
                <input
                  type="file"
                  accept=".pdf,.docx,.csv,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/csv,text/plain"
                  onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                />
                <select
                  value={importDefaultSubjectId}
                  onChange={(e) => setImportDefaultSubjectId(e.target.value)}
                  className="min-h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A]"
                >
                  <option value="">Default Subject (Auto-detect by Grok AI)</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importAutoApprove}
                    onChange={(e) => setImportAutoApprove(e.target.checked)}
                    className="accent-[#0B1F3A]"
                  />
                  Auto-approve extracted MCQs immediately for exams
                </label>
                <p className="text-xs text-[#475569]">
                  Upload any <strong>PDF, Word (.docx), or CSV</strong> of MCQs.
                  Grok AI analyzes the document, preserves Urdu/Arabic RTL, and
                  saves every MCQ directly into your Question Bank.
                </p>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!csvFile || saving}
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? "Analyzing with Grok AI..." : "Analyze & Save to Bank"}
                </Button>
              </form>

              {importErrors.length > 0 && (
                <div className="max-h-40 overflow-auto rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  <p className="font-bold">Row Validation Errors:</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {importErrors.map((err, idx) => (
                      <li key={idx}>
                        Row {err.rowNumber}: {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
