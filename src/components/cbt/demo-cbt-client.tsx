"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import {
  CbtExamScreen,
  type CbtPaletteItem,
  type CbtQuestionView,
} from "./cbt-exam-screen";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { AnimatedContent } from "@/components/reactbits/animated-content";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { DEMO_CBT_META, DEMO_CBT_QUESTIONS } from "@/lib/demo-cbt-data";
import { scoreExamAttempt, type ExamScoreSummary } from "@/lib/cbt-engine";
import { resolveTextDirection } from "@/lib/rtl";
import { cn } from "@/lib/utils";

export function DemoCbtClient() {
  const [stage, setStage] = useState<"intro" | "running" | "result">("intro");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(
    DEMO_CBT_META.durationSeconds
  );
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<ExamScoreSummary | null>(null);

  const handleFinish = useCallback(() => {
    const score = scoreExamAttempt({
      questions: DEMO_CBT_QUESTIONS.map((q) => ({
        examQuestionId: q.id,
        subjectCode: q.subjectCode,
        subjectName: q.subjectName,
        correctOptionId: q.correctOptionId,
        marks: DEMO_CBT_META.marksPerQuestion,
        negativeMarks: DEMO_CBT_META.negativeMarksPerWrong,
      })),
      answers: DEMO_CBT_QUESTIONS.map((q) => ({
        examQuestionId: q.id,
        selectedOptionId: answers[q.id] ?? null,
      })),
      floorAtZero: true,
    });
    setSummary(score);
    setStage("result");
  }, [answers]);

  useEffect(() => {
    if (stage !== "running") return;
    if (remainingSeconds <= 0) {
      handleFinish();
      return;
    }
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, remainingSeconds, handleFinish]);

  function startDemo() {
    setAnswers({});
    setMarked({});
    setCurrentIndex(0);
    setRemainingSeconds(DEMO_CBT_META.durationSeconds);
    setSummary(null);
    setStage("running");
  }

  if (stage === "intro") {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12">
          <AnimatedContent className="w-full">
            <SpotlightCard spotlightColor="rgba(212, 160, 23, 0.14)">
              <CardHeader>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant="gold">Public • No Login Needed</Badge>
                <Badge variant="blue">Real CBT Exam Interface</Badge>
              </div>
              <CardTitle className="text-2xl">{DEMO_CBT_META.title}</CardTitle>
              <CardDescription>{DEMO_CBT_META.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#475569]">Sample Questions</p>
                  <p className="font-bold text-[#0B1F3A]">
                    {DEMO_CBT_QUESTIONS.length} MCQs (EN + Urdu/Arabic RTL)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#475569]">Demo Timer</p>
                  <p className="font-bold text-[#0B1F3A]">
                    {Math.round(DEMO_CBT_META.durationSeconds / 60)} Minutes
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#475569]">Marking</p>
                  <p className="font-bold text-[#0B1F3A]">
                    +1 Correct • No Negative
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="gold"
                  size="lg"
                  onClick={startDemo}
                >
                  Start Free Demo CBT
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" })
                  )}
                >
                  Sign up for full series
                </Link>
              </div>
            </CardContent>
            </SpotlightCard>
          </AnimatedContent>
        </main>
      </div>
    );
  }

  if (stage === "running") {
    const q = DEMO_CBT_QUESTIONS[currentIndex]!;
    const view: CbtQuestionView = {
      examQuestionId: q.id,
      subjectCode: q.subjectCode,
      subjectName: q.subjectName,
      stemText: q.stemText,
      textDirection: q.textDirection,
      options: q.options,
    };
    const palette: CbtPaletteItem[] = DEMO_CBT_QUESTIONS.map((item, idx) => ({
      index: idx,
      examQuestionId: item.id,
      answered: Boolean(answers[item.id]),
      markedForReview: Boolean(marked[item.id]),
    }));

    return (
      <CbtExamScreen
        examTitle={DEMO_CBT_META.title}
        isDemo
        watermarkText="BURAQ ACADEMY • FREE DEMO CBT"
        currentIndex={currentIndex}
        totalQuestions={DEMO_CBT_QUESTIONS.length}
        remainingSeconds={remainingSeconds}
        question={view}
        selectedOptionId={answers[q.id] ?? null}
        isMarkedForReview={Boolean(marked[q.id])}
        palette={palette}
        saveState="saved"
        onSelectOption={(optId) =>
          setAnswers((prev) => ({ ...prev, [q.id]: optId }))
        }
        onToggleMarkForReview={() =>
          setMarked((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
        }
        onNavigate={setCurrentIndex}
        onSubmit={handleFinish}
      />
    );
  }

  // Result stage
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10">
        <Card className="border-[#0B1F3A]/15">
          <CardHeader>
            <Badge variant="gold" className="mb-2 w-fit">
              Free Demo Sample Result
            </Badge>
            <CardTitle className="text-2xl">
              You scored {summary?.finalScore ?? 0} / {summary?.maxScore ?? 0} (
              {summary?.percentage ?? 0}%)
            </CardTitle>
            <CardDescription>
              Correct: {summary?.correctCount ?? 0} • Wrong:{" "}
              {summary?.wrongCount ?? 0} • Unanswered:{" "}
              {summary?.unansweredCount ?? 0}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-xl bg-[#0B1F3A] p-5 text-white flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-base font-bold">
                  Ready for full-length ETEA mock tests &amp; daily quizzes?
                </p>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Sign up to unlock timed CBTs, progress charts, notes, and
                  subject-wise weak-area feedback.
                </p>
              </div>
              <div className="flex gap-2.5">
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ variant: "gold", size: "default" }))}
                >
                  Sign up now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Button
                  type="button"
                  variant="outlineLight"
                  size="default"
                  onClick={startDemo}
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Sample Answer Review
              </h3>
              {DEMO_CBT_QUESTIONS.map((q, idx) => {
                const chosen = answers[q.id] ?? null;
                const isRight = chosen === q.correctOptionId;
                const dir = resolveTextDirection(q.textDirection, q.stemText);
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="blue">
                        Q{idx + 1} • {q.subjectName}
                      </Badge>
                      {isRight ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#065F46]">
                          <CheckCircle2 className="h-4 w-4" /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                          <XCircle className="h-4 w-4" />{" "}
                          {chosen ? "Incorrect" : "Unanswered"}
                        </span>
                      )}
                    </div>
                    <p
                      dir={dir}
                      className={`text-sm font-semibold text-[#0B1F3A] ${
                        dir === "rtl" ? "rtl-content" : ""
                      }`}
                    >
                      {q.stemText}
                    </p>
                    <p
                      dir={dir}
                      className={`text-xs text-[#475569] ${
                        dir === "rtl" ? "rtl-content" : ""
                      }`}
                    >
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
