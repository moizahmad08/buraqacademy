"use client";

import { useState, useEffect } from "react";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid,
  Loader2,
  Send,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { resolveTextDirection, type TextDirectionValue } from "@/lib/rtl";

export interface CbtQuestionView {
  examQuestionId: string;
  subjectName: string;
  subjectCode: string;
  stemText: string;
  textDirection: TextDirectionValue;
  options: { id: string; label: string; text: string }[];
}

export interface CbtPaletteItem {
  index: number;
  examQuestionId: string;
  answered: boolean;
  markedForReview: boolean;
}

export type SaveIndicatorState = "saved" | "saving" | "offline" | "error";

interface CbtExamScreenProps {
  examTitle: string;
  isDemo?: boolean;
  watermarkText: string;
  currentIndex: number;
  totalQuestions: number;
  remainingSeconds: number;
  question: CbtQuestionView | null;
  selectedOptionId: string | null;
  isMarkedForReview: boolean;
  palette: CbtPaletteItem[];
  saveState: SaveIndicatorState;
  loadingQuestion?: boolean;
  submitting?: boolean;
  onSelectOption: (optionId: string | null) => void;
  onToggleMarkForReview: () => void;
  onNavigate: (nextIndex: number) => void;
  onSubmit: () => void;
  onExamEvent?: (eventType: "TAB_SWITCH" | "COPY_ATTEMPT") => void;
}

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

export function CbtExamScreen({
  examTitle,
  isDemo = false,
  watermarkText,
  currentIndex,
  totalQuestions,
  remainingSeconds,
  question,
  selectedOptionId,
  isMarkedForReview,
  palette,
  saveState,
  loadingQuestion = false,
  submitting = false,
  onSelectOption,
  onToggleMarkForReview,
  onNavigate,
  onSubmit,
  onExamEvent,
}: CbtExamScreenProps) {
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  // Log tab switches for human admin review (never auto-penalizing)
  useEffect(() => {
    if (!onExamEvent) return;
    const handleVisibility = () => {
      if (document.hidden) {
        onExamEvent("TAB_SWITCH");
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [onExamEvent]);

  const answeredCount = palette.filter((p) => p.answered).length;
  const markedCount = palette.filter((p) => p.markedForReview).length;
  const unansweredCount = totalQuestions - answeredCount;

  const timerTone =
    remainingSeconds <= 60
      ? "bg-[#DC2626] text-white"
      : remainingSeconds <= 300
        ? "bg-[#D97706] text-white"
        : "bg-[#0B1F3A] text-[#FDE047]";

  const dir = question
    ? resolveTextDirection(question.textDirection, question.stemText)
    : "ltr";

  return (
    <div
      className="exam-protected flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => {
        e.preventDefault();
        onExamEvent?.("COPY_ATTEMPT");
      }}
    >
      {/* Top Bar — Distraction-Free */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {isDemo && <Badge variant="gold">FREE DEMO</Badge>}
              <h1 className="truncate text-sm font-bold text-[#0B1F3A] sm:text-base">
                {examTitle}
              </h1>
            </div>
            {question && (
              <p className="text-xs text-[#475569]">
                {question.subjectName} • Question {currentIndex + 1} of{" "}
                {totalQuestions}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Save Indicator */}
            <div
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${
                saveState === "saved"
                  ? "bg-[#ECFDF5] text-[#065F46]"
                  : saveState === "saving"
                    ? "bg-[#DBEAFE] text-[#1E3A8A]"
                    : "bg-[#FEF2F2] text-[#991B1B]"
              }`}
            >
              {saveState === "saved" && <CheckCircle2 className="h-3.5 w-3.5" />}
              {saveState === "saving" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              {(saveState === "offline" || saveState === "error") && (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>
                {saveState === "saved"
                  ? "Saved"
                  : saveState === "saving"
                    ? "Saving..."
                    : "Offline — retrying"}
              </span>
            </div>

            {/* Server Countdown Timer */}
            <div
              className={`tabular-nums inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold ${timerTone}`}
              aria-live="off"
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>

            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => setConfirmSubmitOpen(true)}
              disabled={submitting}
              className="hidden sm:inline-flex"
            >
              <Send className="h-3.5 w-3.5" />
              Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Question Canvas */}
        <main className="lg:col-span-8">
          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-7">
            {/* Faint Traceable Watermark Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex flex-wrap items-center justify-around gap-12 overflow-hidden opacity-[0.055] select-none"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <span
                  key={idx}
                  className="-rotate-24 whitespace-nowrap text-xs font-bold tracking-wider text-[#0B1F3A]"
                >
                  {watermarkText}
                </span>
              ))}
            </div>

            <div className="relative z-10 space-y-5">
              {/* Question Sub-header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#0B1F3A]">
                    Question {currentIndex + 1} / {totalQuestions}
                  </span>
                  {question && (
                    <Badge variant="blue">{question.subjectCode}</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleMarkForReview}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isMarkedForReview
                        ? "border-[#D97706] bg-[#FFFBEB] text-[#92400E]"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {isMarkedForReview ? "Marked for Review" : "Mark for Review"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobilePaletteOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] lg:hidden"
                  >
                    <Grid className="h-3.5 w-3.5" />
                    Palette
                  </button>
                </div>
              </div>

              {/* Question Stem & Options */}
              {loadingQuestion || !question ? (
                <div className="space-y-4 py-6">
                  <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[#F1F5F9]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#F1F5F9]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#F1F5F9]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#F1F5F9]" />
                </div>
              ) : (
                <>
                  <div
                    dir={dir}
                    className={
                      dir === "rtl"
                        ? "rtl-content text-xl font-semibold text-[#0B1F3A]"
                        : "text-lg font-semibold leading-relaxed text-[#0B1F3A]"
                    }
                  >
                    {question.stemText}
                  </div>

                  <div
                    dir={dir}
                    role="radiogroup"
                    aria-label="Answer options"
                    className="space-y-3"
                  >
                    {question.options.map((opt) => {
                      const selected = selectedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => onSelectOption(opt.id)}
                          className={`flex min-h-14 w-full items-center gap-3.5 rounded-xl border-2 px-4 py-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-[#1D4ED8] bg-[#DBEAFE]/60 text-[#1E3A8A] font-semibold"
                              : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC]"
                          } ${dir === "rtl" ? "rtl-content text-right" : ""}`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              selected
                                ? "bg-[#1D4ED8] text-white"
                                : "bg-[#F1F5F9] text-[#475569]"
                            }`}
                          >
                            {opt.label}
                          </span>
                          <span className="flex-1 text-base">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate(Math.max(0, currentIndex - 1))}
                  disabled={currentIndex === 0 || loadingQuestion}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                {selectedOptionId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectOption(null)}
                  >
                    Clear Selection
                  </Button>
                )}

                {currentIndex < totalQuestions - 1 ? (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() =>
                      onNavigate(Math.min(totalQuestions - 1, currentIndex + 1))
                    }
                    disabled={loadingQuestion}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="gold"
                    onClick={() => setConfirmSubmitOpen(true)}
                    disabled={submitting}
                  >
                    <Send className="h-4 w-4" />
                    Review &amp; Submit
                  </Button>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Desktop Question Palette Sidebar */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-[#0B1F3A]">
              Question Palette
            </h2>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-[#ECFDF5] p-2 text-[#065F46]">
                <p className="font-bold text-base tabular-nums">{answeredCount}</p>
                <p>Answered</p>
              </div>
              <div className="rounded-lg bg-[#FFFBEB] p-2 text-[#92400E]">
                <p className="font-bold text-base tabular-nums">{markedCount}</p>
                <p>Marked</p>
              </div>
              <div className="rounded-lg bg-[#F1F5F9] p-2 text-[#475569]">
                <p className="font-bold text-base tabular-nums">
                  {unansweredCount}
                </p>
                <p>Left</p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {palette.map((item) => {
                const isCurrent = item.index === currentIndex;
                let style =
                  "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]";
                if (isCurrent) {
                  style = "border-[#0B1F3A] bg-[#1D4ED8] text-white";
                } else if (item.markedForReview) {
                  style = "border-[#D97706] bg-[#FFFBEB] text-[#92400E]";
                } else if (item.answered) {
                  style = "border-[#059669] bg-[#ECFDF5] text-[#065F46]";
                }
                return (
                  <button
                    key={item.examQuestionId}
                    type="button"
                    onClick={() => onNavigate(item.index)}
                    className={`flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition-colors cursor-pointer ${style}`}
                  >
                    {item.index + 1}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="gold"
              className="w-full"
              onClick={() => setConfirmSubmitOpen(true)}
              disabled={submitting}
            >
              <Send className="h-4 w-4" />
              Submit Exam
            </Button>
          </div>
        </aside>
      </div>

      {/* Mobile Palette Drawer */}
      {mobilePaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden">
          <div className="w-full rounded-t-2xl bg-white p-5 space-y-4 max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Question Palette
              </h2>
              <button
                type="button"
                onClick={() => setMobilePaletteOpen(false)}
                className="rounded-lg p-2 text-[#475569]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {palette.map((item) => {
                const isCurrent = item.index === currentIndex;
                let style = "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]";
                if (isCurrent) style = "border-[#0B1F3A] bg-[#1D4ED8] text-white";
                else if (item.markedForReview)
                  style = "border-[#D97706] bg-[#FFFBEB] text-[#92400E]";
                else if (item.answered)
                  style = "border-[#059669] bg-[#ECFDF5] text-[#065F46]";

                return (
                  <button
                    key={item.examQuestionId}
                    type="button"
                    onClick={() => {
                      onNavigate(item.index);
                      setMobilePaletteOpen(false);
                    }}
                    className={`flex h-11 items-center justify-center rounded-lg border text-xs font-bold ${style}`}
                  >
                    {item.index + 1}
                  </button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="gold"
              className="w-full"
              onClick={() => {
                setMobilePaletteOpen(false);
                setConfirmSubmitOpen(true);
              }}
            >
              Submit Exam
            </Button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#D97706]" />
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A]">
                  Confirm Exam Submission
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Once submitted, your answers are locked and scored.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] p-3 text-center text-xs">
              <div>
                <p className="text-lg font-bold text-[#065F46]">
                  {answeredCount}
                </p>
                <p className="text-[#475569]">Answered</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#92400E]">{markedCount}</p>
                <p className="text-[#475569]">Marked</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#DC2626]">
                  {unansweredCount}
                </p>
                <p className="text-[#475569]">Unanswered</p>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmSubmitOpen(false)}
                disabled={submitting}
              >
                Continue Exam
              </Button>
              <Button
                type="button"
                variant="primary"
                className="flex-1"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmit();
                }}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Submit Now"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
