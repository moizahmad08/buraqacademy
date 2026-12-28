"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Languages, XCircle } from "lucide-react";
import { TiltedCard } from "./tilted-card";

const PREVIEW_QUESTIONS = {
  en: {
    subject: "Pedagogy • Q4 of 10",
    stem: "Which assessment approach helps a teacher monitor student learning continuously during instruction?",
    options: [
      { id: "a", label: "A", text: "Summative assessment" },
      { id: "b", label: "B", text: "Formative assessment" },
      { id: "c", label: "C", text: "Placement testing only" },
    ],
    correctId: "b",
    isRtl: false,
  },
  ur: {
    subject: "اردو قواعد • Q8 of 10",
    stem: "اردو قواعد کے مطابق وہ اسم جو کسی خاص شخص، جگہ یا چیز کا نام ہو کیا کہلاتا ہے؟",
    options: [
      { id: "a", label: "A", text: "اسم نکرہ" },
      { id: "b", label: "B", text: "اسم معرفہ" },
      { id: "c", label: "C", text: "اسم صفت" },
    ],
    correctId: "b",
    isRtl: true,
  },
} as const;

/**
 * Live interactive 3D-tilted CBT Hero simulator: visitors can click answers
 * and switch between English & Urdu RTL right inside the Hero section!
 */
export function InteractiveHeroCbt() {
  const [lang, setLang] = useState<"en" | "ur">("en");
  const [selected, setSelected] = useState<string>("b");
  const [seconds, setSeconds] = useState(892);

  useEffect(() => {
    const id = setInterval(() => {
      setSeconds((s) => (s > 1 ? s - 1 : 892));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const q = PREVIEW_QUESTIONS[lang];
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <TiltedCard maxTiltDeg={6}>
      <div className="rounded-3xl border border-white/20 bg-white/95 p-5 text-[#0F172A] shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-6">
        {/* Top Exam Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              Interactive CBT Engine
            </p>
            <p className="text-sm font-extrabold text-[#0B1F3A]">
              ETEA Teaching Mock #1
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#065F46]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669] animate-pulse" />
              Autosaved
            </span>
            <span className="tabular-nums rounded-lg bg-[#0B1F3A] px-2.5 py-1 font-mono text-xs font-bold text-[#FDE047]">
              {mins}:{secs}
            </span>
          </div>
        </div>

        {/* Language Toggle Pill (English vs Urdu RTL) */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#475569]">{q.subject}</span>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] p-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setLang("en");
                setSelected("b");
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 transition-all cursor-pointer ${
                lang === "en"
                  ? "bg-[#0B1F3A] text-white"
                  : "text-[#475569] hover:text-[#0B1F3A]"
              }`}
            >
              <Languages className="h-3 w-3" />
              English
            </button>
            <button
              type="button"
              onClick={() => {
                setLang("ur");
                setSelected("b");
              }}
              className={`rounded-full px-2.5 py-0.5 transition-all cursor-pointer ${
                lang === "ur"
                  ? "bg-[#0B1F3A] text-[#FDE047]"
                  : "text-[#475569] hover:text-[#0B1F3A]"
              }`}
            >
              اردو RTL
            </button>
          </div>
        </div>

        {/* Interactive Question + Clickable Options */}
        <div className="mt-4 space-y-3" dir={q.isRtl ? "rtl" : "ltr"}>
          <p
            className={`font-bold text-[#0B1F3A] ${
              q.isRtl ? "rtl-content text-base" : "text-sm leading-relaxed"
            }`}
          >
            {q.stem}
          </p>

          <div className="space-y-2">
            {q.options.map((opt) => {
              const isSelected = selected === opt.id;
              const isCorrect = opt.id === q.correctId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelected(opt.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-xs transition-all cursor-pointer ${
                    isSelected && isCorrect
                      ? "border-[#059669] bg-[#ECFDF5] font-bold text-[#065F46]"
                      : isSelected && !isCorrect
                        ? "border-[#DC2626] bg-[#FEF2F2] font-bold text-[#991B1B]"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:bg-[#F8FAFC]"
                  } ${q.isRtl ? "rtl-content text-sm" : "text-left"}`}
                >
                  <span>
                    ({opt.label}) {opt.text}
                  </span>
                  {isSelected && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  )}
                  {isSelected && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5 text-xs">
          <span className="text-[#475569]">Try clicking an option above</span>
          <Link
            href="/demo-test"
            className="inline-flex items-center gap-1 font-extrabold text-[#1D4ED8] hover:underline"
          >
            Launch Full 10-MCQ Demo
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </TiltedCard>
  );
}
