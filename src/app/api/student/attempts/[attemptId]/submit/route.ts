import { NextResponse } from "next/server";
import { AttemptStatus, type Prisma } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { scoreExamAttempt } from "@/lib/cbt-engine";
import { notifyStudentOfExamResult } from "@/lib/notifications";

/**
 * Idempotent exam submission:
 * Double-submission (e.g., double-click or manual submit racing auto-submit)
 * ALWAYS produces and returns exactly ONE ExamResult.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json({ error: "Access refused." }, { status: 403 });
    }

    const { attemptId } = await context.params;
    const studentId = session.user.studentId;
    const now = new Date();

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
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

    if (!attempt || attempt.studentId !== studentId) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    // Already submitted -> return existing single result idempotently
    if (attempt.result) {
      return NextResponse.json({
        attemptId: attempt.id,
        alreadySubmitted: true,
        resultsPublished: Boolean(attempt.result.publishedAt),
        redirectTo: `/portal/results/${attempt.id}`,
      });
    }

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

    const result = await prisma.$transaction(async (tx) => {
      // Atomic conditional transition prevents duplicate scoring races
      await tx.examAttempt.updateMany({
        where: {
          id: attemptId,
          status: AttemptStatus.IN_PROGRESS,
        },
        data: {
          status:
            now > attempt.deadlineAt
              ? AttemptStatus.AUTO_SUBMITTED
              : AttemptStatus.SUBMITTED,
          submittedAt: now,
          activeSessionId: null,
        },
      });

      const publishedAt = attempt.exam.resultsPublishedAt ? now : null;

      return tx.examResult.upsert({
        where: { attemptId },
        update: {},
        create: {
          attemptId,
          examId: attempt.examId,
          studentId,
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

    if (result.publishedAt) {
      notifyStudentOfExamResult({
        userId: session.user.id,
        studentName: session.user.name,
        studentPhone: session.user.phoneE164,
        examTitle: attempt.exam.title,
        attemptId: attempt.id,
        finalScore: Number(result.finalScore),
        maxScore: Number(result.maxScore),
        percentage: Number(result.percentage),
      }).catch((err) => {
        console.error("[Submit] Exam result notification error:", err);
      });
    }

    return NextResponse.json({
      attemptId: attempt.id,
      alreadySubmitted: false,
      resultsPublished: Boolean(result.publishedAt),
      redirectTo: `/portal/results/${attempt.id}`,
    });
  } catch (error) {
    console.error("[API /student/attempts/submit POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to submit exam." },
      { status: 500 }
    );
  }
}
