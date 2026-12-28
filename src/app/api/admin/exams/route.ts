import { NextRequest, NextResponse } from "next/server";
import { ExamStatus, ReviewStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { createExamSchema } from "@/lib/exam-validation";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const exams = await prisma.exam.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        course: { select: { id: true, title: true } },
        _count: {
          select: {
            examQuestions: true,
            attempts: true,
            results: true,
          },
        },
      },
    });

    return NextResponse.json({ exams });
  } catch (error) {
    console.error("[API /admin/exams GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load exams." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the exam configuration errors.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const uniqueQuestionIds = Array.from(new Set(d.questionIds));

    // Strictly verify every selected question is APPROVED
    const approved = await prisma.question.findMany({
      where: {
        id: { in: uniqueQuestionIds },
        reviewStatus: ReviewStatus.APPROVED,
      },
      select: { id: true },
    });

    if (approved.length !== uniqueQuestionIds.length) {
      return NextResponse.json(
        {
          error:
            "Only APPROVED questions from the Question Bank can be added to an exam.",
        },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.create({
      data: {
        title: d.title,
        courseId: d.courseId ?? null,
        examType: d.examType,
        status: ExamStatus.DRAFT,
        durationSeconds: d.durationMinutes * 60,
        opensAt: d.opensAt ? new Date(d.opensAt) : null,
        closesAt: d.closesAt ? new Date(d.closesAt) : null,
        maxAttempts: d.maxAttempts,
        defaultMarksPerQuestion: d.defaultMarksPerQuestion,
        negativeMarksPerWrong: d.negativeMarksPerWrong,
        floorAtZero: d.floorAtZero,
        shuffleQuestions: d.shuffleQuestions,
        shuffleOptions: d.shuffleOptions,
        createdByUserId: session.user.id,
        examQuestions: {
          create: uniqueQuestionIds.map((qId, idx) => ({
            questionId: qId,
            sortOrder: idx,
          })),
        },
      },
      include: {
        _count: { select: { examQuestions: true } },
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "EXAM_CREATED",
      entityType: "exam",
      entityId: exam.id,
      metadata: {
        title: exam.title,
        questionCount: uniqueQuestionIds.length,
        durationSeconds: exam.durationSeconds,
      },
    });

    return NextResponse.json({ exam }, { status: 201 });
  } catch (error) {
    console.error("[API /admin/exams POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create exam." },
      { status: 500 }
    );
  }
}
