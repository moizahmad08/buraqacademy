import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import { requireActiveStudentPage } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogoutButton } from "@/components/auth/logout-button";
import { resolveTextDirection } from "@/lib/rtl";
import type { SubjectBreakdownItem } from "@/lib/cbt-engine";

export default async function StudentResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await requireActiveStudentPage();
  const { attemptId } = await params;

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      result: true,
      answers: true,
      exam: {
        include: {
          examQuestions: {
            orderBy: { sortOrder: "asc" },
            include: {
              question: {
                include: {
                  subject: { select: { name: true, code: true } },
                  options: { orderBy: { sortOrder: "asc" } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!attempt || attempt.studentId !== session.user.studentId || !attempt.result) {
    notFound();
  }

  const isPublished = Boolean(
    attempt.result.publishedAt || attempt.exam.resultsPublishedAt
  );
  const breakdown =
    (attempt.result.subjectBreakdownJson as unknown as SubjectBreakdownItem[]) ||
    [];
  const answerMap = new Map(
    attempt.answers.map((a) => [a.examQuestionId, a.selectedOptionId])
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Portal
            </Link>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <Card>
          <CardHeader>
            <Badge variant={isPublished ? "success" : "warning"} className="mb-2 w-fit">
              {isPublished ? "Result Published" : "Submitted — Pending Publication"}
            </Badge>
            <CardTitle className="text-2xl">{attempt.exam.title}</CardTitle>
            <CardDescription>
              Attempt #{attempt.attemptNumber} •{" "}
              {attempt.submittedAt
                ? `Submitted ${attempt.submittedAt.toLocaleString()}`
                : "Submitted"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {!isPublished ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#DBEAFE]/50 p-4 text-sm text-[#1E3A8A]">
                <Clock className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  Your answers were safely saved and submitted. Official scores
                  and answer review will unlock here as soon as the admin
                  publishes results for this exam.
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-[#475569]">Final Score</p>
                    <p className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                      {Number(attempt.result.finalScore).toFixed(2)} /{" "}
                      {Number(attempt.result.maxScore).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#475569]">Percentage</p>
                    <p className="text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                      {Number(attempt.result.percentage).toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#475569]">Correct / Wrong</p>
                    <p className="text-lg font-bold text-[#065F46] tabular-nums">
                      {attempt.result.correctCount} /{" "}
                      <span className="text-[#DC2626]">
                        {attempt.result.wrongCount}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#475569]">Unanswered</p>
                    <p className="text-lg font-bold text-[#475569] tabular-nums">
                      {attempt.result.unansweredCount}
                    </p>
                  </div>
                </div>

                {/* Subject-wise Weak-Area Feedback */}
                {breakdown.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[#0B1F3A]">
                      Subject-Wise Performance &amp; Weak Areas
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {breakdown.map((sub) => (
                        <div
                          key={sub.subjectCode}
                          className={`flex items-center justify-between rounded-xl border p-3.5 text-sm ${
                            sub.isWeak
                              ? "border-[#FECACA] bg-[#FEF2F2]"
                              : "border-[#E2E8F0] bg-white"
                          }`}
                        >
                          <div>
                            <p className="font-bold text-[#0B1F3A]">
                              {sub.subjectName}
                            </p>
                            <p className="text-xs text-[#475569]">
                              {sub.correct} / {sub.total} correct
                            </p>
                          </div>
                          <Badge variant={sub.isWeak ? "danger" : "success"}>
                            {sub.percentage}% {sub.isWeak ? "• Focus" : ""}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Answer Review (Strictly gated by reviewReleased) */}
                {attempt.exam.reviewReleased ? (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
                    <h3 className="text-base font-bold text-[#0B1F3A]">
                      Answer Review &amp; Explanations
                    </h3>
                    {attempt.exam.examQuestions.map((eq, idx) => {
                      const selectedId = answerMap.get(eq.id) ?? null;
                      const correctOpt = eq.question.options.find(
                        (o) => o.isCorrect
                      );
                      const isRight =
                        selectedId !== null && selectedId === correctOpt?.id;
                      const dir = resolveTextDirection(
                        eq.question.textDirection,
                        eq.question.stemText
                      );

                      return (
                        <div
                          key={eq.id}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="blue">
                              Q{idx + 1} • {eq.question.subject.name}
                            </Badge>
                            {isRight ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#065F46]">
                                <CheckCircle2 className="h-4 w-4" /> Correct
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                                <XCircle className="h-4 w-4" />{" "}
                                {selectedId ? "Incorrect" : "Unanswered"}
                              </span>
                            )}
                          </div>
                          <p
                            dir={dir}
                            className={`text-sm font-semibold text-[#0B1F3A] ${
                              dir === "rtl" ? "rtl-content" : ""
                            }`}
                          >
                            {eq.question.stemText}
                          </p>
                          <div dir={dir} className="grid gap-1.5 sm:grid-cols-2">
                            {eq.question.options.map((opt) => {
                              const isChosen = opt.id === selectedId;
                              return (
                                <div
                                  key={opt.id}
                                  className={`rounded-lg border px-3 py-2 text-xs ${
                                    opt.isCorrect
                                      ? "border-[#059669] bg-[#ECFDF5] font-semibold text-[#065F46]"
                                      : isChosen
                                        ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                                  } ${dir === "rtl" ? "rtl-content" : ""}`}
                                >
                                  ({opt.optionLabel}) {opt.optionText}
                                </div>
                              );
                            })}
                          </div>
                          {eq.question.explanation && (
                            <p
                              dir={dir}
                              className={`text-xs text-[#475569] ${
                                dir === "rtl" ? "rtl-content" : ""
                              }`}
                            >
                              <strong>Explanation:</strong>{" "}
                              {eq.question.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">
                    Detailed answer review &amp; explanations have not been
                    released for this exam yet.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
