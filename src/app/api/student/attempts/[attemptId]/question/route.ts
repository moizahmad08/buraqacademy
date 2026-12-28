import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import {
  computeRemainingSeconds,
  type ShuffledQuestionEntry,
} from "@/lib/cbt-engine";

/**
 * Serves ONE question at a time for an active CBT attempt.
 * Strictly strips `isCorrect` and `explanation` so correct answers never reach the browser.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Session ended or expired.", code: "SESSION_REVOKED" },
        { status: 401 }
      );
    }
    if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json({ error: "Access refused." }, { status: 403 });
    }

    const { attemptId } = await context.params;
    const indexParam = Number.parseInt(
      request.nextUrl.searchParams.get("index") || "0",
      10
    );

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          select: {
            id: true,
            title: true,
            durationSeconds: true,
          },
        },
        answers: {
          select: {
            examQuestionId: true,
            selectedOptionId: true,
            isMarkedForReview: true,
          },
        },
      },
    });

    if (!attempt || attempt.studentId !== session.user.studentId) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return NextResponse.json(
        { error: "This exam attempt has already been submitted.", submitted: true },
        { status: 409 }
      );
    }

    if (
      attempt.activeSessionId &&
      attempt.activeSessionId !== session.sessionId
    ) {
      return NextResponse.json(
        {
          error: "This attempt is bound to another session.",
          code: "SESSION_CONFLICT",
        },
        { status: 409 }
      );
    }

    const now = new Date();
    const order = (attempt.questionOrderJson as unknown as ShuffledQuestionEntry[]) || [];
    const safeIndex = Math.min(
      Math.max(0, Number.isFinite(indexParam) ? indexParam : 0),
      Math.max(0, order.length - 1)
    );
    const currentEntry = order[safeIndex];
    if (!currentEntry) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    // Update heartbeat asynchronously-safe
    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: { lastHeartbeatAt: now },
    });

    // Fetch ONLY safe non-answer fields for this single question
    const question = await prisma.question.findUnique({
      where: { id: currentEntry.questionId },
      select: {
        id: true,
        stemText: true,
        textDirection: true,
        languageCode: true,
        subject: { select: { name: true, code: true } },
        options: {
          select: {
            id: true,
            optionText: true,
          },
        },
      },
    });

    if (!question) {
      return NextResponse.json({ error: "Question record missing." }, { status: 404 });
    }

    const optionById = new Map(question.options.map((o) => [o.id, o]));
    const letters = ["A", "B", "C", "D", "E", "F"];
    const orderedOptions = currentEntry.optionOrder
      .map((optId, idx) => {
        const found = optionById.get(optId);
        if (!found) return null;
        return {
          id: found.id,
          label: letters[idx] ?? String(idx + 1),
          text: found.optionText,
        };
      })
      .filter((x): x is { id: string; label: string; text: string } => x !== null);

    const answerMap = new Map(
      attempt.answers.map((a) => [a.examQuestionId, a])
    );

    const palette = order.map((entry, idx) => {
      const saved = answerMap.get(entry.examQuestionId);
      return {
        index: idx,
        examQuestionId: entry.examQuestionId,
        answered: Boolean(saved?.selectedOptionId),
        markedForReview: Boolean(saved?.isMarkedForReview),
      };
    });

    const currentAnswer = answerMap.get(currentEntry.examQuestionId);

    return NextResponse.json({
      examTitle: attempt.exam.title,
      index: safeIndex,
      totalQuestions: order.length,
      remainingSeconds: computeRemainingSeconds(now, attempt.deadlineAt),
      deadlineAt: attempt.deadlineAt,
      watermark: `${session.user.name} • ${session.user.phoneE164} • ${session.user.studentCode ?? ""}`,
      question: {
        examQuestionId: currentEntry.examQuestionId,
        subjectName: question.subject.name,
        subjectCode: question.subject.code,
        stemText: question.stemText,
        textDirection: question.textDirection,
        options: orderedOptions,
      },
      savedAnswer: {
        selectedOptionId: currentAnswer?.selectedOptionId ?? null,
        isMarkedForReview: currentAnswer?.isMarkedForReview ?? false,
      },
      palette,
    });
  } catch (error) {
    console.error("[API /student/attempts/question GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load question." },
      { status: 500 }
    );
  }
}
