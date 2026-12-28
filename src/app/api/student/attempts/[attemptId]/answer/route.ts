import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { autosaveAnswerSchema } from "@/lib/exam-validation";
import {
  computeRemainingSeconds,
  isWithinSubmissionWindow,
} from "@/lib/cbt-engine";

/**
 * Fast, idempotent autosave endpoint tuned for 300 concurrent CBT students.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Session ended.", code: "SESSION_REVOKED" },
        { status: 401 }
      );
    }
    if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json({ error: "Access refused." }, { status: 403 });
    }

    const { attemptId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = autosaveAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid answer payload." },
        { status: 400 }
      );
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        studentId: true,
        status: true,
        activeSessionId: true,
        deadlineAt: true,
      },
    });

    if (!attempt || attempt.studentId !== session.user.studentId) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return NextResponse.json(
        { error: "Exam already submitted." },
        { status: 409 }
      );
    }
    if (
      attempt.activeSessionId &&
      attempt.activeSessionId !== session.sessionId
    ) {
      return NextResponse.json(
        { error: "Session conflict.", code: "SESSION_CONFLICT" },
        { status: 409 }
      );
    }

    const now = new Date();
    if (!isWithinSubmissionWindow(now, attempt.deadlineAt, 10)) {
      return NextResponse.json(
        { error: "Exam time has expired.", expired: true },
        { status: 409 }
      );
    }

    const { examQuestionId, selectedOptionId, isMarkedForReview, clientSeq } =
      parsed.data;

    // Ignore stale out-of-order network retries using clientSeq
    const existing = await prisma.attemptAnswer.findUnique({
      where: {
        attemptId_examQuestionId: { attemptId, examQuestionId },
      },
      select: { clientSeq: true },
    });

    if (!existing || clientSeq >= existing.clientSeq) {
      await prisma.attemptAnswer.upsert({
        where: {
          attemptId_examQuestionId: { attemptId, examQuestionId },
        },
        update: {
          selectedOptionId,
          isMarkedForReview,
          clientSeq,
          answeredAt: now,
        },
        create: {
          attemptId,
          examQuestionId,
          selectedOptionId,
          isMarkedForReview,
          clientSeq,
          answeredAt: now,
        },
      });
    }

    await prisma.examAttempt.update({
      where: { id: attemptId },
      data: { lastHeartbeatAt: now },
    });

    return NextResponse.json({
      saved: true,
      savedAt: now.toISOString(),
      remainingSeconds: computeRemainingSeconds(now, attempt.deadlineAt),
    });
  } catch (error) {
    console.error("[API /student/attempts/answer POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to save answer." },
      { status: 500 }
    );
  }
}
