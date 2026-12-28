import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { keyCorrectionSchema } from "@/lib/exam-validation";
import { scoreExamAttempt } from "@/lib/cbt-engine";
import { writeAuditLog } from "@/lib/audit";

/**
 * Audited post-publication answer-key correction (Launch Plan Sections 6 & 8).
 * Updates the correct option, increments exam.keyVersion, recalculates all
 * locked results, and writes immutable ExamResultRevision + AuditLog entries.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const { examId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = keyCorrectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Provide questionId, newCorrectOptionId, and a detailed audit reason.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { questionId, newCorrectOptionId, reason } = parsed.data;

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        examQuestions: {
          include: {
            question: {
              include: {
                subject: { select: { code: true, name: true } },
                options: true,
              },
            },
          },
        },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    const targetEq = exam.examQuestions.find(
      (eq) => eq.questionId === questionId
    );
    if (!targetEq) {
      return NextResponse.json(
        { error: "Question does not belong to this exam." },
        { status: 404 }
      );
    }

    const validNewOption = targetEq.question.options.find(
      (o) => o.id === newCorrectOptionId
    );
    if (!validNewOption) {
      return NextResponse.json(
        { error: "Selected option does not belong to this question." },
        { status: 400 }
      );
    }

    const previousKeyVersion = exam.keyVersion;
    const nextKeyVersion = previousKeyVersion + 1;

    const recalculatedCount = await prisma.$transaction(async (tx) => {
      // 1. Update answer key on QuestionOption
      await tx.questionOption.updateMany({
        where: { questionId },
        data: { isCorrect: false },
      });
      await tx.questionOption.update({
        where: { id: newCorrectOptionId },
        data: { isCorrect: true },
      });

      // 2. Increment exam keyVersion
      await tx.exam.update({
        where: { id: examId },
        data: { keyVersion: nextKeyVersion },
      });

      // 3. Build updated scoring spec
      const scoringQuestions = exam.examQuestions.map((eq) => {
        const correctOptId =
          eq.questionId === questionId
            ? newCorrectOptionId
            : (eq.question.options.find((o) => o.isCorrect)?.id ?? "");

        return {
          examQuestionId: eq.id,
          subjectCode: eq.question.subject.code,
          subjectName: eq.question.subject.name,
          correctOptionId: correctOptId,
          marks: Number(eq.marksOverride ?? exam.defaultMarksPerQuestion),
          negativeMarks: Number(
            eq.negativeMarksOverride ?? exam.negativeMarksPerWrong
          ),
        };
      });

      // 4. Recalculate existing ExamResults with revision history
      const existingResults = await tx.examResult.findMany({
        where: { examId },
        include: {
          attempt: {
            include: {
              answers: {
                select: { examQuestionId: true, selectedOptionId: true },
              },
            },
          },
        },
      });

      for (const res of existingResults) {
        const score = scoreExamAttempt({
          questions: scoringQuestions,
          answers: res.attempt.answers,
          floorAtZero: exam.floorAtZero,
        });

        await tx.examResultRevision.create({
          data: {
            resultId: res.id,
            previousKeyVersion: res.keyVersion,
            newKeyVersion: nextKeyVersion,
            previousScore: res.finalScore,
            newScore: score.finalScore,
            reason,
            approvedByUserId: session.user.id,
          },
        });

        await tx.examResult.update({
          where: { id: res.id },
          data: {
            keyVersion: nextKeyVersion,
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
          },
        });
      }

      return existingResults.length;
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "EXAM_KEY_CORRECTED",
      entityType: "exam",
      entityId: examId,
      reason,
      metadata: {
        questionId,
        newCorrectOptionId,
        previousKeyVersion,
        nextKeyVersion,
        recalculatedCount,
      },
    });

    return NextResponse.json({
      message: `Answer key corrected (v${nextKeyVersion}). Recalculated ${recalculatedCount} result(s) with full audit trail.`,
      keyVersion: nextKeyVersion,
      recalculatedCount,
    });
  } catch (error) {
    console.error("[API /admin/exams/key-correction POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to apply answer key correction." },
      { status: 500 }
    );
  }
}
