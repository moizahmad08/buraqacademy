import { randomInt } from "crypto";

export interface ShuffledQuestionEntry {
  examQuestionId: string;
  questionId: string;
  optionOrder: string[]; // Ordered QuestionOption IDs
}

export interface ScoringQuestionInput {
  examQuestionId: string;
  subjectCode: string;
  subjectName: string;
  correctOptionId: string;
  marks: number;
  negativeMarks: number;
}

export interface ScoringAnswerInput {
  examQuestionId: string;
  selectedOptionId: string | null;
}

export interface SubjectBreakdownItem {
  subjectCode: string;
  subjectName: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
  isWeak: boolean;
}

export interface ExamScoreSummary {
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  rawScore: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  subjectBreakdown: SubjectBreakdownItem[];
}

/**
 * Computes the server-authoritative attempt deadline:
 * min(startedAt + durationSeconds, exam.closesAt).
 */
export function computeAttemptDeadline(
  startedAt: Date,
  durationSeconds: number,
  closesAt: Date | null
): Date {
  const durationDeadline = new Date(
    startedAt.getTime() + durationSeconds * 1000
  );
  if (!closesAt) return durationDeadline;
  return closesAt.getTime() < durationDeadline.getTime()
    ? closesAt
    : durationDeadline;
}

/**
 * Allows a short server grace window (default 10s) for in-flight saves/submissions
 * right as the timer hits 00:00 on flaky mobile networks.
 */
export function isWithinSubmissionWindow(
  now: Date,
  deadlineAt: Date,
  graceSeconds = 10
): boolean {
  return now.getTime() <= deadlineAt.getTime() + graceSeconds * 1000;
}

export function computeRemainingSeconds(now: Date, deadlineAt: Date): number {
  return Math.max(0, Math.floor((deadlineAt.getTime() - now.getTime()) / 1000));
}

/**
 * Cryptographically unbiased Fisher-Yates shuffle.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Builds and persists per-attempt randomized question and option order.
 */
export function buildAttemptQuestionOrder(
  examQuestions: {
    id: string;
    questionId: string;
    optionIds: string[];
  }[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean
): ShuffledQuestionEntry[] {
  const orderedQuestions = shuffleQuestions
    ? shuffleArray(examQuestions)
    : [...examQuestions];

  return orderedQuestions.map((eq) => ({
    examQuestionId: eq.id,
    questionId: eq.questionId,
    optionOrder: shuffleOptions ? shuffleArray(eq.optionIds) : [...eq.optionIds],
  }));
}

export function roundTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Pure CBT scoring engine:
 * - Unanswered scores 0
 * - Correct adds question marks
 * - Wrong subtracts negativeMarks (default 0)
 * - Floor at zero when floorAtZero is true
 * - Rounded to 2 decimal places
 * - Computes subject-wise breakdown highlighting weak subjects (< 60%)
 */
export function scoreExamAttempt(params: {
  questions: ScoringQuestionInput[];
  answers: ScoringAnswerInput[];
  floorAtZero: boolean;
}): ExamScoreSummary {
  const answerByEqId = new Map(
    params.answers.map((a) => [a.examQuestionId, a.selectedOptionId])
  );

  let attemptedCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let rawScore = 0;
  let maxScore = 0;

  const subjectMap = new Map<
    string,
    {
      subjectCode: string;
      subjectName: string;
      total: number;
      correct: number;
      wrong: number;
      unanswered: number;
    }
  >();

  for (const q of params.questions) {
    maxScore += q.marks;
    const selected = answerByEqId.get(q.examQuestionId) ?? null;

    let sub = subjectMap.get(q.subjectCode);
    if (!sub) {
      sub = {
        subjectCode: q.subjectCode,
        subjectName: q.subjectName,
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
      };
      subjectMap.set(q.subjectCode, sub);
    }
    sub.total += 1;

    if (!selected) {
      unansweredCount += 1;
      sub.unanswered += 1;
    } else if (selected === q.correctOptionId) {
      attemptedCount += 1;
      correctCount += 1;
      rawScore += q.marks;
      sub.correct += 1;
    } else {
      attemptedCount += 1;
      wrongCount += 1;
      rawScore -= q.negativeMarks;
      sub.wrong += 1;
    }
  }

  const roundedRaw = roundTwoDecimals(rawScore);
  const finalScore = params.floorAtZero
    ? roundTwoDecimals(Math.max(0, roundedRaw))
    : roundedRaw;
  const roundedMax = roundTwoDecimals(maxScore);
  const percentage =
    roundedMax > 0 ? roundTwoDecimals((finalScore / roundedMax) * 100) : 0;

  const subjectBreakdown: SubjectBreakdownItem[] = Array.from(
    subjectMap.values()
  ).map((s) => {
    const pct = s.total > 0 ? roundTwoDecimals((s.correct / s.total) * 100) : 0;
    return {
      ...s,
      percentage: pct,
      isWeak: pct < 60,
    };
  });

  return {
    totalQuestions: params.questions.length,
    attemptedCount,
    correctCount,
    wrongCount,
    unansweredCount,
    rawScore: roundedRaw,
    finalScore,
    maxScore: roundedMax,
    percentage,
    subjectBreakdown,
  };
}
