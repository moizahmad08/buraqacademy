import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { upsertQuestionSchema } from "@/lib/question-validation";
import { writeAuditLog } from "@/lib/audit";

const VALID_REVIEW_STATUSES = new Set<string>([
  ReviewStatus.DRAFT,
  ReviewStatus.IN_REVIEW,
  ReviewStatus.APPROVED,
  ReviewStatus.ARCHIVED,
]);

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const statusParam = request.nextUrl.searchParams.get("status") || "ALL";
    const subjectId = request.nextUrl.searchParams.get("subjectId") || "";
    const query = (request.nextUrl.searchParams.get("q") || "").trim();

    const whereClause: Record<string, unknown> = {};
    if (statusParam !== "ALL" && VALID_REVIEW_STATUSES.has(statusParam)) {
      whereClause.reviewStatus = statusParam as ReviewStatus;
    }
    if (subjectId) {
      whereClause.subjectId = subjectId;
    }
    if (query) {
      whereClause.OR = [
        { stemText: { contains: query, mode: "insensitive" } },
        { sourceReference: { contains: query, mode: "insensitive" } },
      ];
    }

    const questions = await prisma.question.findMany({
      where: whereClause,
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        subject: { select: { id: true, name: true, code: true } },
        topic: { select: { id: true, name: true } },
        options: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            optionLabel: true,
            optionText: true,
            isCorrect: true,
            sortOrder: true,
          },
        },
        createdBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
      },
    });

    return NextResponse.json({ questions });
  } catch (error) {
    console.error("[API /admin/questions GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load questions." },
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
    const question = await prisma.question.create({
      data: {
        subjectId: d.subjectId,
        topicId: d.topicId ?? null,
        stemText: d.stemText,
        textDirection: d.textDirection,
        languageCode: d.languageCode,
        explanation: d.explanation,
        sourceReference: d.sourceReference,
        difficulty: d.difficulty,
        reviewStatus: ReviewStatus.DRAFT,
        createdByUserId: session.user.id,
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
        subject: { select: { id: true, name: true, code: true } },
        topic: { select: { id: true, name: true } },
        options: { orderBy: { sortOrder: "asc" } },
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "QUESTION_CREATED",
      entityType: "question",
      entityId: question.id,
      metadata: {
        subjectId: d.subjectId,
        textDirection: d.textDirection,
        languageCode: d.languageCode,
      },
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error("[API /admin/questions POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create question." },
      { status: 500 }
    );
  }
}
