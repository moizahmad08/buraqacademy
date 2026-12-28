"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ExamRow {
  id: string;
  title: string;
  examType: string;
  status: string;
  durationSeconds: number;
  maxAttempts: number;
  resultsPublishedAt: string | null;
  reviewReleased: boolean;
  keyVersion: number;
  course: { id: string; title: string } | null;
  _count: { examQuestions: number; attempts: number; results: number };
}

interface ApprovedQuestionRow {
  id: string;
  stemText: string;
  subject: { code: string; name: string };
}

export function ExamBuilderManager() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [approvedQuestions, setApprovedQuestions] = useState<
    ApprovedQuestionRow[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Builder form
  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState("MOCK_EXAM");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [marksPerQ, setMarksPerQ] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [examFile, setExamFile] = useState<File | null>(null);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [examRes, qRes] = await Promise.all([
        fetch("/api/admin/exams", { cache: "no-store" }),
        fetch("/api/admin/questions?status=APPROVED", { cache: "no-store" }),
      ]);
      if (examRes.ok) {
        const d = await examRes.json();
        setExams(d.exams || []);
      }
      if (qRes.ok) {
        const d = await qRes.json();
        setApprovedQuestions(d.questions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function toggleQuestion(id: string) {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((q) => q !== id) : [...prev, id]
    );
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!examFile && selectedQuestionIds.length === 0) {
      setError(
        "Upload a PDF, Word (.docx), or CSV file—or optionally select questions from the Question Bank below."
      );
      return;
    }

    setSaving(true);
    try {
      if (examFile) {
        const formData = new FormData();
        formData.append("title", title);
        formData.append("examType", examType);
        formData.append("durationMinutes", String(durationMinutes));
        formData.append("defaultMarksPerQuestion", String(marksPerQ));
        formData.append("negativeMarksPerWrong", String(negativeMarks));
        formData.append("maxAttempts", String(maxAttempts));
        formData.append("file", examFile);
        if (selectedQuestionIds.length > 0) {
          formData.append(
            "selectedQuestionIds",
            JSON.stringify(selectedQuestionIds)
          );
        }

        const res = await fetch("/api/admin/exams/from-file", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to analyze file and create exam.");
          return;
        }
        setNotice(data.message);
      } else {
        const res = await fetch("/api/admin/exams", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            examType,
            durationMinutes: Number(durationMinutes),
            defaultMarksPerQuestion: Number(marksPerQ),
            negativeMarksPerWrong: Number(negativeMarks),
            maxAttempts: Number(maxAttempts),
            floorAtZero: true,
            shuffleQuestions: true,
            shuffleOptions: true,
            questionIds: selectedQuestionIds,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to create exam.");
          return;
        }
        setNotice(`Exam "${data.exam.title}" created in Draft state.`);
      }

      setTitle("");
      setExamFile(null);
      setSelectedQuestionIds([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function runExamAction(
    examId: string,
    action:
      | "PUBLISH"
      | "REVERT_DRAFT"
      | "CLOSE"
      | "PUBLISH_RESULTS"
      | "RELEASE_REVIEW"
  ) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/exams/${examId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Action failed.");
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
        {/* Create Exam Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-lg">Create New CBT Exam</CardTitle>
              <Badge variant="gold">
                <Sparkles className="mr-1 h-3 w-3" />
                Grok AI Upload
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateExam} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Exam Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly ETEA PST Mock #1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Exam Type
                  </label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
                  >
                    <option value="DAILY_QUIZ">Daily Quiz</option>
                    <option value="WEEKLY_TEST">Weekly Test</option>
                    <option value="MOCK_EXAM">Mock Exam</option>
                    <option value="FULL_CBT">Full-Length CBT</option>
                    <option value="DEMO">Demo CBT</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Duration (Minutes)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Marks / Question
                  </label>
                  <Input
                    type="number"
                    step="0.25"
                    min={0.25}
                    value={marksPerQ}
                    onChange={(e) => setMarksPerQ(Number(e.target.value))}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Negative Marks (Default 0)
                  </label>
                  <Input
                    type="number"
                    step="0.25"
                    min={0}
                    value={negativeMarks}
                    onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Max Attempts (Default 1)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value))}
                />
              </div>

              {/* Direct PDF / Word / CSV Upload */}
              <div className="rounded-xl border-2 border-dashed border-[#1D4ED8]/40 bg-[#DBEAFE]/20 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                  <FileUp className="h-4 w-4 text-[#1D4ED8]" />
                  <span>
                    Upload Test File: PDF, Word (.docx), or CSV (Auto-Saved to
                    MCQs Bank)
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.csv,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/csv,text/plain"
                  onChange={(e) => setExamFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-3.5 py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                <p className="text-[11px] leading-relaxed text-[#475569]">
                  {examFile
                    ? `Selected: ${examFile.name} — Grok AI will extract every MCQ, save them automatically in your Question Bank, and build this exam.`
                    : "Upload any PDF, Word (.docx), or CSV test paper directly. You do not need to pick from the Question Bank unless you also want to mix in existing questions."}
                </p>
              </div>

              {/* Optional Question Bank Picker */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#475569]">
                  Optional: Also Pick from Question Bank (
                  {selectedQuestionIds.length} selected /{" "}
                  {approvedQuestions.length} available)
                </p>
                <div className="max-h-40 space-y-1.5 overflow-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  {approvedQuestions.length === 0 ? (
                    <p className="text-xs text-[#475569]">
                      No saved bank questions yet—upload a PDF, Word, or CSV
                      above and they will be saved to the bank automatically!
                    </p>
                  ) : (
                    approvedQuestions.map((q) => (
                      <label
                        key={q.id}
                        className="flex cursor-pointer items-start gap-2 rounded-md bg-white p-2 text-xs border border-[#E2E8F0]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedQuestionIds.includes(q.id)}
                          onChange={() => toggleQuestion(q.id)}
                          className="mt-0.5 accent-[#0B1F3A]"
                        />
                        <span className="line-clamp-2 text-[#0F172A]">
                          <strong>[{q.subject.code}]</strong> {q.stemText}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {examFile
                      ? "Analyzing File with Grok AI & Building Exam..."
                      : "Creating Exam..."}
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    {examFile
                      ? "Analyze File, Save to Bank & Create Exam"
                      : "Create Draft Exam"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Existing Exams & Rollback/Publish Controls */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              Exams &amp; Result Publication ({exams.length})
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
            ) : exams.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No exams created yet. Upload a PDF, Word, or CSV test paper on
                the left to create your first exam!
              </p>
            ) : (
              exams.map((exam) => (
                <div
                  key={exam.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#0B1F3A]">{exam.title}</p>
                      <p className="text-xs text-[#475569]">
                        {exam._count.examQuestions} Qs •{" "}
                        {Math.round(exam.durationSeconds / 60)} min •{" "}
                        {exam._count.attempts} attempt(s) • Key v
                        {exam.keyVersion}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          exam.status === "PUBLISHED"
                            ? "success"
                            : exam.status === "CLOSED"
                              ? "neutral"
                              : "warning"
                        }
                      >
                        {exam.status}
                      </Badge>
                      {exam.reviewReleased && (
                        <Badge variant="blue">Review Released</Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {exam.status === "DRAFT" && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => runExamAction(exam.id, "PUBLISH")}
                      >
                        Publish Exam
                      </Button>
                    )}
                    {exam.status === "PUBLISHED" && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => runExamAction(exam.id, "REVERT_DRAFT")}
                        >
                          Revert to Draft (Rollback)
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => runExamAction(exam.id, "CLOSE")}
                        >
                          Close Exam
                        </Button>
                      </>
                    )}
                    {!exam.resultsPublishedAt && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          runExamAction(exam.id, "PUBLISH_RESULTS")
                        }
                      >
                        Publish Results
                      </Button>
                    )}
                    {!exam.reviewReleased && (
                      <Button
                        type="button"
                        variant="gold"
                        size="sm"
                        onClick={() => runExamAction(exam.id, "RELEASE_REVIEW")}
                      >
                        Release Answer Review
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
