import { NextResponse } from "next/server";
import {
  AttemptStatus,
  EnrollmentStatus,
  ExamStatus,
  type Prisma,
} from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import {
  buildAttemptQuestionOrder,
  computeAttemptDeadline,
  computeRemainingSeconds,
} from "@/lib/cbt-engine";

const ACTIVE_SESSION_LOCK_MS = 90 * 1000;

export async function POST(
  _request: Request,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json(
        { error: "Active approved student account required." },
        { status: 403 }
      );
    }

    const { examId } = await context.params;
    const studentId = session.user.studentId;
    const now = new Date();

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        examQuestions: {
          orderBy: { sortOrder: "asc" },
          include: {
            question: {
              include: {
                options: {
                  orderBy: { sortOrder: "asc" },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    if (!exam || exam.status !== ExamStatus.PUBLISHED) {
      return NextResponse.json(
        { error: "This exam is not currently available." },
        { status: 404 }
      );
    }

    if (exam.opensAt && now < exam.opensAt) {
      return NextResponse.json(
        { error: "This exam has not opened yet." },
        { status: 403 }
      );
    }
    if (exam.closesAt && now >= exam.closesAt) {
      return NextResponse.json(
        { error: "This exam closing time has passed." },
        { status: 403 }
      );
    }

    if (exam.courseId) {
      const enrolled = await prisma.enrollment.findFirst({
        where: {
          studentId,
          courseId: exam.courseId,
          status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
        },
        select: { id: true },
      });
      if (!enrolled) {
        return NextResponse.json(
          { error: "You are not enrolled in the course required for this exam." },
          { status: 403 }
        );
      }
    }

    // Check for an existing IN_PROGRESS attempt
    const inProgress = await prisma.examAttempt.findFirst({
      where: {
        examId,
        studentId,
        status: AttemptStatus.IN_PROGRESS,
      },
    });

    if (inProgress) {
      if (now >= inProgress.deadlineAt) {
        return NextResponse.json(
          { error: "Your exam attempt timer has expired. Please submit." },
          { status: 409 }
        );
      }

      // Prevent simultaneous exam across two sessions
      if (
        inProgress.activeSessionId &&
        inProgress.activeSessionId !== session.sessionId &&
        now.getTime() - inProgress.lastHeartbeatAt.getTime() <
          ACTIVE_SESSION_LOCK_MS
      ) {
        return NextResponse.json(
          {
            error:
              "This exam attempt is already active in another session. Simultaneous exam sessions are blocked.",
          },
          { status: 409 }
        );
      }

      await prisma.examAttempt.update({
        where: { id: inProgress.id },
        data: {
          activeSessionId: session.sessionId,
          lastHeartbeatAt: now,
        },
      });

      return NextResponse.json({
        attemptId: inProgress.id,
        resumed: true,
        deadlineAt: inProgress.deadlineAt,
        remainingSeconds: computeRemainingSeconds(now, inProgress.deadlineAt),
        totalQuestions: exam.examQuestions.length,
      });
    }

    // Check attempt limits
    const previousAttemptsCount = await prisma.examAttempt.count({
      where: { examId, studentId },
    });

    if (previousAttemptsCount >= exam.maxAttempts) {
      return NextResponse.json(
        { error: `Maximum attempts (${exam.maxAttempts}) reached for this exam.` },
        { status: 403 }
      );
    }

    const questionOrder = buildAttemptQuestionOrder(
      exam.examQuestions.map((eq) => ({
        id: eq.id,
        questionId: eq.questionId,
        optionIds: eq.question.options.map((o) => o.id),
      })),
      exam.shuffleQuestions,
      exam.shuffleOptions
    );

    const deadlineAt = computeAttemptDeadline(
      now,
      exam.durationSeconds,
      exam.closesAt
    );

    const attempt = await prisma.examAttempt.create({
      data: {
        examId,
        studentId,
        attemptNumber: previousAttemptsCount + 1,
        status: AttemptStatus.IN_PROGRESS,
        activeSessionId: session.sessionId,
        lastHeartbeatAt: now,
        startedAt: now,
        deadlineAt,
        questionOrderJson: questionOrder as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json(
      {
        attemptId: attempt.id,
        resumed: false,
        deadlineAt: attempt.deadlineAt,
        remainingSeconds: computeRemainingSeconds(now, attempt.deadlineAt),
        totalQuestions: questionOrder.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /student/exams/start POST] Error:", error);
    return NextResponse.json(
      { error: "Unable to start exam attempt." },
      { status: 500 }
    );
  }
}
