import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { reviewQuestionActionSchema } from "@/lib/question-validation";
import { writeAuditLog } from "@/lib/audit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ questionId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const { questionId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = reviewQuestionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid review action." },
        { status: 400 }
      );
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: { options: { select: { isCorrect: true } } },
    });

    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    const { action, reason } = parsed.data;
    const now = new Date();
    let nextStatus: ReviewStatus;

    if (action === "APPROVE") {
      const correctCount = question.options.filter((o) => o.isCorrect).length;
      if (question.options.length < 2 || correctCount !== 1) {
        return NextResponse.json(
          {
            error:
              "Question cannot be approved unless it has at least 2 options and exactly 1 correct answer.",
          },
          { status: 400 }
        );
      }
      nextStatus = ReviewStatus.APPROVED;
    } else if (action === "SUBMIT_REVIEW") {
      nextStatus = ReviewStatus.IN_REVIEW;
    } else if (action === "RETURN_DRAFT") {
      nextStatus = ReviewStatus.DRAFT;
    } else {
      nextStatus = ReviewStatus.ARCHIVED;
    }

    const updated = await prisma.question.update({
      where: { id: questionId },
      data: {
        reviewStatus: nextStatus,
        approvedByUserId:
          nextStatus === ReviewStatus.APPROVED ? session.user.id : null,
        approvedAt: nextStatus === ReviewStatus.APPROVED ? now : null,
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: `QUESTION_${action}`,
      entityType: "question",
      entityId: questionId,
      reason: reason || null,
      metadata: {
        previousStatus: question.reviewStatus,
        newStatus: nextStatus,
      },
    });

    return NextResponse.json({
      message: `Question moved to ${nextStatus.replace("_", " ")}.`,
      reviewStatus: updated.reviewStatus,
    });
  } catch (error) {
    console.error("[API /admin/questions/review POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to update question review status." },
      { status: 500 }
    );
  }
}
