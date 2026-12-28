import { AttemptStatus, PrismaClient, type Prisma } from "@prisma/client";
import { scoreExamAttempt } from "../src/lib/cbt-engine";

const prisma = new PrismaClient();
const GRACE_MS = 15 * 1000; // 15s after server deadline (absorbs 10s transit grace)
const POLL_INTERVAL_MS = 15 * 1000;

/**
 * Finds and safely auto-submits any IN_PROGRESS exam attempts whose server deadline
 * (plus 15s grace buffer) has passed. Idempotent via unique ExamResult(attemptId).
 */
export async function sweepExpiredExamAttempts(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - GRACE_MS);

  const expiredAttempts = await prisma.examAttempt.findMany({
    where: {
      status: AttemptStatus.IN_PROGRESS,
      deadlineAt: { lte: cutoff },
    },
    take: 50,
    include: {
      result: true,
      answers: {
        select: { examQuestionId: true, selectedOptionId: true },
      },
      exam: {
        include: {
          examQuestions: {
            include: {
              question: {
                include: {
                  subject: { select: { code: true, name: true } },
                  options: {
                    where: { isCorrect: true },
                    select: { id: true },
                    take: 1,
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  let processed = 0;

  for (const attempt of expiredAttempts) {
    const scoringQuestions = attempt.exam.examQuestions.map((eq) => ({
      examQuestionId: eq.id,
      subjectCode: eq.question.subject.code,
      subjectName: eq.question.subject.name,
      correctOptionId: eq.question.options[0]?.id ?? "",
      marks: Number(eq.marksOverride ?? attempt.exam.defaultMarksPerQuestion),
      negativeMarks: Number(
        eq.negativeMarksOverride ?? attempt.exam.negativeMarksPerWrong
      ),
    }));

    const score = scoreExamAttempt({
      questions: scoringQuestions,
      answers: attempt.answers,
      floorAtZero: attempt.exam.floorAtZero,
    });

    await prisma.$transaction(async (tx) => {
      const updated = await tx.examAttempt.updateMany({
        where: {
          id: attempt.id,
          status: AttemptStatus.IN_PROGRESS,
        },
        data: {
          status: AttemptStatus.AUTO_SUBMITTED,
          submittedAt: now,
          activeSessionId: null,
        },
      });

      if (updated.count === 0) return;

      const publishedAt = attempt.exam.resultsPublishedAt ? now : null;

      await tx.examResult.upsert({
        where: { attemptId: attempt.id },
        update: {},
        create: {
          attemptId: attempt.id,
          examId: attempt.examId,
          studentId: attempt.studentId,
          keyVersion: attempt.exam.keyVersion,
          totalQuestions: score.totalQuestions,
          attemptedCount: score.attemptedCount,
          correctCount: score.correctCount,
          wrongCount: score.wrongCount,
          unansweredCount: score.unansweredCount,
          rawScore: score.rawScore,
          finalScore: score.finalScore,
          maxScore: score.maxScore,
          percentage: score.percentage,
          subjectBreakdownJson:
            score.subjectBreakdown as unknown as Prisma.InputJsonValue,
          isLocked: Boolean(publishedAt),
          publishedAt,
        },
      });
    });

    processed++;
  }

  return processed;
}

async function runWorkerLoop() {
  console.info("[Buraq Worker] Auto-submit worker started.");
  while (true) {
    try {
      const count = await sweepExpiredExamAttempts();
      if (count > 0) {
        console.info(`[Buraq Worker] Auto-submitted ${count} expired attempt(s).`);
      }
    } catch (err) {
      console.error("[Buraq Worker] Sweep error:", err);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

if (require.main === module) {
  runWorkerLoop().catch((err) => {
    console.error("[Buraq Worker] Fatal error:", err);
    process.exit(1);
  });
}
