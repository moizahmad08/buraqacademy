import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { upsertQuestionSchema } from "@/lib/question-validation";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(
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
    const existing = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true, reviewStatus: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = upsertQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the question validation errors.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    // Editing an APPROVED question moves it back to IN_REVIEW until re-approved
    const nextStatus =
      existing.reviewStatus === ReviewStatus.APPROVED
        ? ReviewStatus.IN_REVIEW
        : existing.reviewStatus;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.questionOption.deleteMany({ where: { questionId } });

      return tx.question.update({
        where: { id: questionId },
        data: {
          subjectId: d.subjectId,
          topicId: d.topicId ?? null,
          stemText: d.stemText,
          textDirection: d.textDirection,
          languageCode: d.languageCode,
          explanation: d.explanation,
          sourceReference: d.sourceReference,
          difficulty: d.difficulty,
          reviewStatus: nextStatus,
          approvedByUserId: null,
          approvedAt: null,
          options: {
            create: d.options.map((opt, idx) => ({
              optionLabel: opt.optionLabel,
              optionText: opt.optionText,
              isCorrect: opt.isCorrect,
              sortOrder: idx,
            })),
          },
        },
        include: {
          options: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "QUESTION_UPDATED",
      entityType: "question",
      entityId: questionId,
      metadata: {
        previousStatus: existing.reviewStatus,
        newStatus: nextStatus,
      },
    });

    return NextResponse.json({ question: updated });
  } catch (error) {
    console.error("[API /admin/questions PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update question." },
      { status: 500 }
    );
  }
}
