"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  CbtExamScreen,
  type CbtPaletteItem,
  type CbtQuestionView,
  type SaveIndicatorState,
} from "./cbt-exam-screen";
import { Button } from "@/components/ui/button";

interface LiveCbtClientProps {
  examId: string;
}

export function LiveCbtClient({ examId }: LiveCbtClientProps) {
  const router = useRouter();
  const seqRef = useRef(0);
  const submittingRef = useRef(false);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState("Loading Exam...");
  const [watermarkText, setWatermarkText] = useState("Buraq Academy");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [question, setQuestion] = useState<CbtQuestionView | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isMarkedForReview, setIsMarkedForReview] = useState(false);
  const [palette, setPalette] = useState<CbtPaletteItem[]>([]);
  const [saveState, setSaveState] = useState<SaveIndicatorState>("saved");
  const [loadingQuestion, setLoadingQuestion] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);

  const fetchQuestion = useCallback(
    async (attId: string, index: number) => {
      setLoadingQuestion(true);
      try {
        const res = await fetch(
          `/api/student/attempts/${attId}/question?index=${index}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.status === 401) {
          router.push("/login?reason=session_ended");
          return;
        }
        if (!res.ok) {
          if (data.submitted) {
            router.push(`/portal/results/${attId}`);
            return;
          }
          setFatalError(data.error || "Unable to load exam question.");
          return;
        }

        setExamTitle(data.examTitle);
        setWatermarkText(data.watermark);
        setCurrentIndex(data.index);
        setTotalQuestions(data.totalQuestions);
        setRemainingSeconds(data.remainingSeconds);
        setQuestion(data.question);
        setSelectedOptionId(data.savedAnswer.selectedOptionId);
        setIsMarkedForReview(data.savedAnswer.isMarkedForReview);
        setPalette(data.palette);
      } catch {
        setSaveState("offline");
      } finally {
        setLoadingQuestion(false);
      }
    },
    [router]
  );

  // Start or resume attempt on mount
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch(`/api/student/exams/${examId}/start`, {
          method: "POST",
        });
        const data = await res.json();
        if (!active) return;
        if (res.status === 401) {
          router.push("/login?reason=session_ended");
          return;
        }
        if (!res.ok) {
          setFatalError(data.error || "Could not start this exam.");
          return;
        }
        setAttemptId(data.attemptId);
        setRemainingSeconds(data.remainingSeconds);
        await fetchQuestion(data.attemptId, 0);
      } catch {
        if (active) setFatalError("Network error while starting exam.");
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [examId, fetchQuestion, router]);

  const handleSubmit = useCallback(async () => {
    if (!attemptId || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}/submit`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.redirectTo) {
        router.push(data.redirectTo);
        return;
      }
      setFatalError(data.error || "Failed to submit exam.");
    } catch {
      setFatalError("Network error while submitting. Please click Submit again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, router]);

  // Countdown tick + automatic safe submission at 00:00
  useEffect(() => {
    if (!attemptId || fatalError) return;
    if (remainingSeconds <= 0) {
      handleSubmit();
      return;
    }
    const id = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [attemptId, remainingSeconds, fatalError, handleSubmit]);

  async function persistAnswer(
    nextOptionId: string | null,
    nextMarked: boolean
  ) {
    if (!attemptId || !question) return;
    const seq = ++seqRef.current;

    setSelectedOptionId(nextOptionId);
    setIsMarkedForReview(nextMarked);
    setPalette((prev) =>
      prev.map((p) =>
        p.examQuestionId === question.examQuestionId
          ? {
              ...p,
              answered: Boolean(nextOptionId),
              markedForReview: nextMarked,
            }
          : p
      )
    );
    setSaveState("saving");

    const attemptSave = async (retriesLeft: number): Promise<void> => {
      try {
        const res = await fetch(`/api/student/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            examQuestionId: question.examQuestionId,
            selectedOptionId: nextOptionId,
            isMarkedForReview: nextMarked,
            clientSeq: seq,
          }),
        });
        if (res.status === 401) {
          router.push("/login?reason=session_ended");
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          if (data.expired) {
            handleSubmit();
            return;
          }
          throw new Error(data.error || "Save failed");
        }
        if (typeof data.remainingSeconds === "number") {
          setRemainingSeconds(data.remainingSeconds);
        }
        setSaveState("saved");
      } catch {
        setSaveState("offline");
        if (retriesLeft > 0) {
          setTimeout(() => {
            attemptSave(retriesLeft - 1);
          }, 2500);
        }
      }
    };

    await attemptSave(3);
  }

  function logExamEvent(eventType: "TAB_SWITCH" | "COPY_ATTEMPT") {
    if (!attemptId) return;
    fetch(`/api/student/attempts/${attemptId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType,
        metadata: { questionIndex: currentIndex },
      }),
    }).catch(() => {});
  }

  if (fatalError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
        <div className="max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 text-center shadow-sm space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-[#DC2626]" />
          <h1 className="text-lg font-bold text-[#0B1F3A]">
            Exam Session Notice
          </h1>
          <p className="text-sm text-[#475569]">{fatalError}</p>
          <Button
            type="button"
            variant="primary"
            onClick={() => router.push("/portal")}
          >
            Return to Student Portal
          </Button>
        </div>
      </div>
    );
  }

  if (!attemptId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-[#0B1F3A]" />
        <p className="text-sm font-semibold text-[#475569]">
          Preparing secure CBT session...
        </p>
      </div>
    );
  }

  return (
    <CbtExamScreen
      examTitle={examTitle}
      watermarkText={watermarkText}
      currentIndex={currentIndex}
      totalQuestions={totalQuestions}
      remainingSeconds={remainingSeconds}
      question={question}
      selectedOptionId={selectedOptionId}
      isMarkedForReview={isMarkedForReview}
      palette={palette}
      saveState={saveState}
      loadingQuestion={loadingQuestion}
      submitting={submitting}
      onSelectOption={(optId) => persistAnswer(optId, isMarkedForReview)}
      onToggleMarkForReview={() =>
        persistAnswer(selectedOptionId, !isMarkedForReview)
      }
      onNavigate={(idx) => fetchQuestion(attemptId, idx)}
      onSubmit={handleSubmit}
      onExamEvent={logExamEvent}
    />
  );
}
