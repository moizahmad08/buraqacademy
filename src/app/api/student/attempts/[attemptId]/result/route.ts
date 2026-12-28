import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(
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

    if (!attempt || attempt.studentId !== session.user.studentId) {
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

    if (!attempt.result) {
      return NextResponse.json(
        { error: "Attempt has not been scored yet." },
        { status: 404 }
      );
    }

    if (!attempt.result.publishedAt && !attempt.exam.resultsPublishedAt) {
      return NextResponse.json({
        examTitle: attempt.exam.title,
        published: false,
        submittedAt: attempt.submittedAt,
        message:
          "Your exam has been safely submitted. Results and answer review will appear once published by the admin.",
      });
    }

    const answerByEq = new Map(
      attempt.answers.map((a) => [a.examQuestionId, a.selectedOptionId])
    );

    const review = attempt.exam.reviewReleased
      ? attempt.exam.examQuestions.map((eq, idx) => {
          const selectedId = answerByEq.get(eq.id) ?? null;
          const correctOpt = eq.question.options.find((o) => o.isCorrect);
          return {
            number: idx + 1,
            subjectName: eq.question.subject.name,
            stemText: eq.question.stemText,
            textDirection: eq.question.textDirection,
            explanation: eq.question.explanation,
            selectedOptionId: selectedId,
            correctOptionId: correctOpt?.id ?? null,
            isCorrect: selectedId !== null && selectedId === correctOpt?.id,
            options: eq.question.options.map((o) => ({
              id: o.id,
              label: o.optionLabel,
              text: o.optionText,
              isCorrect: o.isCorrect,
            })),
          };
        })
      : null;

    return NextResponse.json({
      examTitle: attempt.exam.title,
      published: true,
      reviewReleased: attempt.exam.reviewReleased,
      result: {
        finalScore: Number(attempt.result.finalScore),
        maxScore: Number(attempt.result.maxScore),
        percentage: Number(attempt.result.percentage),
        totalQuestions: attempt.result.totalQuestions,
        attemptedCount: attempt.result.attemptedCount,
        correctCount: attempt.result.correctCount,
        wrongCount: attempt.result.wrongCount,
        unansweredCount: attempt.result.unansweredCount,
        subjectBreakdown: attempt.result.subjectBreakdownJson,
      },
      review,
    });
  } catch (error) {
    console.error("[API /student/attempts/result GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load exam result." },
      { status: 500 }
    );
  }
}
