import { describe, expect, it } from "vitest";
import {
  computeAttemptDeadline,
  isWithinSubmissionWindow,
  buildAttemptQuestionOrder,
  scoreExamAttempt,
} from "@/lib/cbt-engine";
import {
  createExamSchema,
  keyCorrectionSchema,
} from "@/lib/exam-validation";
import { DEMO_CBT_QUESTIONS } from "@/lib/demo-cbt-data";

describe("Phase 5 — CBT Timer & Server Deadline", () => {
  it("uses earlier of start + duration or exam closesAt", () => {
    const start = new Date("2026-12-28T10:00:00.000Z");
    const duration = 3600; // 60 min -> 11:00

    // No close time -> 11:00
    expect(computeAttemptDeadline(start, duration, null).toISOString()).toBe(
      "2026-12-28T11:00:00.000Z"
    );

    // Earlier close time (10:30) wins
    const earlyClose = new Date("2026-12-28T10:30:00.000Z");
    expect(
      computeAttemptDeadline(start, duration, earlyClose).toISOString()
    ).toBe("2026-12-28T10:30:00.000Z");

    // Later close time (12:00) -> 11:00 wins
    const lateClose = new Date("2026-12-28T12:00:00.000Z");
    expect(
      computeAttemptDeadline(start, duration, lateClose).toISOString()
    ).toBe("2026-12-28T11:00:00.000Z");
  });

  it("enforces submission grace window", () => {
    const deadline = new Date("2026-12-28T11:00:00.000Z");
    expect(
      isWithinSubmissionWindow(new Date("2026-12-28T11:00:08.000Z"), deadline, 10)
    ).toBe(true);
    expect(
      isWithinSubmissionWindow(new Date("2026-12-28T11:00:15.000Z"), deadline, 10)
    ).toBe(false);
  });
});

describe("Phase 5 — Per-Attempt Randomization", () => {
  it("preserves all questions and option IDs when shuffled", () => {
    const order = buildAttemptQuestionOrder(
      [
        { id: "eq-1", questionId: "q-1", optionIds: ["o1", "o2", "o3", "o4"] },
        { id: "eq-2", questionId: "q-2", optionIds: ["o5", "o6", "o7", "o8"] },
      ],
      true,
      true
    );

    expect(order).toHaveLength(2);
    expect(order.map((e) => e.examQuestionId).sort()).toEqual(["eq-1", "eq-2"]);
    const eq1 = order.find((e) => e.examQuestionId === "eq-1")!;
    expect([...eq1.optionOrder].sort()).toEqual(["o1", "o2", "o3", "o4"]);
  });
});

describe("Phase 5 — CBT Scoring Engine", () => {
  it("scores default exam accurately (no negative marking, unanswered=0, 2 decimals)", () => {
    const score = scoreExamAttempt({
      questions: [
        {
          examQuestionId: "eq1",
          subjectCode: "PED",
          subjectName: "Pedagogy",
          correctOptionId: "a",
          marks: 1,
          negativeMarks: 0,
        },
        {
          examQuestionId: "eq2",
          subjectCode: "PED",
          subjectName: "Pedagogy",
          correctOptionId: "b",
          marks: 1,
          negativeMarks: 0,
        },
        {
          examQuestionId: "eq3",
          subjectCode: "URDU",
          subjectName: "Urdu",
          correctOptionId: "c",
          marks: 1,
          negativeMarks: 0,
        },
      ],
      answers: [
        { examQuestionId: "eq1", selectedOptionId: "a" }, // correct
        { examQuestionId: "eq2", selectedOptionId: "wrong" }, // wrong
        // eq3 unanswered
      ],
      floorAtZero: true,
    });

    expect(score.correctCount).toBe(1);
    expect(score.wrongCount).toBe(1);
    expect(score.unansweredCount).toBe(1);
    expect(score.finalScore).toBe(1);
    expect(score.maxScore).toBe(3);
    expect(score.percentage).toBe(33.33);
    expect(
      score.subjectBreakdown.find((s) => s.subjectCode === "URDU")?.isWeak
    ).toBe(true);
  });

  it("floors negative total at zero when floorAtZero is enabled", () => {
    const score = scoreExamAttempt({
      questions: [
        {
          examQuestionId: "eq1",
          subjectCode: "SCI",
          subjectName: "Science",
          correctOptionId: "a",
          marks: 1,
          negativeMarks: 0.5,
        },
        {
          examQuestionId: "eq2",
          subjectCode: "SCI",
          subjectName: "Science",
          correctOptionId: "b",
          marks: 1,
          negativeMarks: 0.5,
        },
      ],
      answers: [
        { examQuestionId: "eq1", selectedOptionId: "x" },
        { examQuestionId: "eq2", selectedOptionId: "y" },
      ],
      floorAtZero: true,
    });

    expect(score.rawScore).toBe(-1);
    expect(score.finalScore).toBe(0);
    expect(score.percentage).toBe(0);
  });
});

describe("Phase 5 — Validation & Free Demo CBT Dataset", () => {
  it("validates exam builder and audited key correction schemas", () => {
    expect(
      createExamSchema.safeParse({
        title: "Mock #1",
        durationMinutes: 60,
        questionIds: [],
      }).success
    ).toBe(false);

    expect(
      keyCorrectionSchema.safeParse({
        questionId: "11111111-1111-4111-8111-111111111111",
        newCorrectOptionId: "22222222-2222-4222-8222-222222222222",
        reason: "hi",
      }).success
    ).toBe(false);

    expect(
      keyCorrectionSchema.safeParse({
        questionId: "11111111-1111-4111-8111-111111111111",
        newCorrectOptionId: "22222222-2222-4222-8222-222222222222",
        reason: "Verified against KP Textbook 2026 edition page 42.",
      }).success
    ).toBe(true);
  });

  it("includes both English LTR and Urdu/Arabic RTL questions in the Free Demo CBT", () => {
    expect(DEMO_CBT_QUESTIONS.length).toBeGreaterThanOrEqual(5);
    expect(DEMO_CBT_QUESTIONS.some((q) => q.textDirection === "RTL")).toBe(true);
    expect(DEMO_CBT_QUESTIONS.some((q) => q.textDirection === "LTR")).toBe(true);
  });
});
