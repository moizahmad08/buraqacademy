import { NextRequest, NextResponse } from "next/server";
import { ExamStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { examStatusActionSchema } from "@/lib/exam-validation";
import { writeAuditLog } from "@/lib/audit";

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
    const parsed = examStatusActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid exam status action." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: { _count: { select: { examQuestions: true } } },
    });
    if (!exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    const { action, reason } = parsed.data;
    const now = new Date();

    if (action === "PUBLISH") {
      if (exam._count.examQuestions === 0) {
        return NextResponse.json(
          { error: "Cannot publish an exam with zero questions." },
          { status: 400 }
        );
      }
      await prisma.exam.update({
        where: { id: examId },
        data: { status: ExamStatus.PUBLISHED },
      });
    } else if (action === "REVERT_DRAFT") {
      // Exam-day rollback capability (Launch Plan Section 11)
      await prisma.exam.update({
        where: { id: examId },
        data: { status: ExamStatus.DRAFT },
      });
    } else if (action === "CLOSE") {
      await prisma.exam.update({
        where: { id: examId },
        data: { status: ExamStatus.CLOSED },
      });
    } else if (action === "PUBLISH_RESULTS") {
      await prisma.$transaction([
        prisma.exam.update({
          where: { id: examId },
          data: { resultsPublishedAt: now },
        }),
        prisma.examResult.updateMany({
          where: { examId, publishedAt: null },
          data: { publishedAt: now, isLocked: true },
        }),
      ]);
    } else if (action === "RELEASE_REVIEW") {
      await prisma.$transaction([
        prisma.exam.update({
          where: { id: examId },
          data: {
            resultsPublishedAt: exam.resultsPublishedAt ?? now,
            reviewReleased: true,
          },
        }),
        prisma.examResult.updateMany({
          where: { examId, publishedAt: null },
          data: { publishedAt: now, isLocked: true },
        }),
      ]);
    }

    await writeAuditLog({
      actorUserId: session.user.id,
      action: `EXAM_${action}`,
      entityType: "exam",
      entityId: examId,
      reason: reason || null,
      metadata: { previousStatus: exam.status },
    });

    return NextResponse.json({
      message: `Exam action ${action.replace(/_/g, " ")} completed.`,
    });
  } catch (error) {
    console.error("[API /admin/exams/status POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to update exam status." },
      { status: 500 }
    );
  }
}
