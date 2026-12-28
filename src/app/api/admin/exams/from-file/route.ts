import { NextRequest, NextResponse } from "next/server";
import { ExamStatus, ExamType, ReviewStatus } from "@prisma/client";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { parseAndSaveMcqDocument } from "@/lib/mcq-bank-saver";
import { writeAuditLog } from "@/lib/audit";

const examFromFileMetaSchema = z.object({
  title: z.string().trim().min(3, "Exam title must be at least 3 characters.").max(200),
  examType: z
    .enum(["DEMO", "DAILY_QUIZ", "WEEKLY_TEST", "MOCK_EXAM", "FULL_CBT"])
    .default("MOCK_EXAM"),
  durationMinutes: z.coerce.number().int().min(1).max(360).default(60),
  defaultMarksPerQuestion: z.coerce.number().min(0.25).max(100).default(1),
  negativeMarksPerWrong: z.coerce.number().min(0).max(50).default(0),
  maxAttempts: z.coerce.number().int().min(1).max(20).default(1),
  defaultSubjectId: z.string().uuid().optional().nullable(),
});

/**
 * Creates a CBT Exam directly from an uploaded PDF, Word (.docx), or CSV file
 * (optionally combined with selected Question Bank IDs).
 * Automatically analyzes the file with Grok AI, saves every MCQ into the
 * Question Bank as APPROVED, and links them to the new Exam.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { error: "Invalid multipart/form-data upload." },
        { status: 400 }
      );
    }

    const parsedMeta = examFromFileMetaSchema.safeParse({
      title: String(formData.get("title") || ""),
      examType: String(formData.get("examType") || "MOCK_EXAM"),
      durationMinutes: formData.get("durationMinutes") || 60,
      defaultMarksPerQuestion: formData.get("defaultMarksPerQuestion") || 1,
      negativeMarksPerWrong: formData.get("negativeMarksPerWrong") || 0,
      maxAttempts: formData.get("maxAttempts") || 1,
      defaultSubjectId:
        typeof formData.get("defaultSubjectId") === "string" &&
        String(formData.get("defaultSubjectId")).trim().length > 0
          ? String(formData.get("defaultSubjectId")).trim()
          : null,
    });

    if (!parsedMeta.success) {
      return NextResponse.json(
        {
          error: "Please check the exam details.",
          fieldErrors: parsedMeta.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Optional existing Question Bank IDs
    let bankQuestionIds: string[] = [];
    const rawBankIds = formData.get("selectedQuestionIds");
    if (typeof rawBankIds === "string" && rawBankIds.trim()) {
      try {
        const parsedIds = JSON.parse(rawBankIds);
        if (Array.isArray(parsedIds)) {
          bankQuestionIds = parsedIds.filter((id): id is string => typeof id === "string");
        }
      } catch {
        bankQuestionIds = [];
      }
    }

    // Uploaded PDF / Word (.docx) / CSV file
    const fileEntry = formData.get("file");
    let extractedQuestionIds: string[] = [];
    let usedGrokAi = false;
    let uploadedFilename: string | null = null;

    if (fileEntry instanceof File && fileEntry.size > 0) {
      uploadedFilename = fileEntry.name;
      const bytes = new Uint8Array(await fileEntry.arrayBuffer());
      const saved = await parseAndSaveMcqDocument({
        filename: fileEntry.name,
        bytes,
        actorUserId: session.user.id,
        targetReviewStatus: ReviewStatus.APPROVED,
        defaultSubjectId: parsedMeta.data.defaultSubjectId,
      });
      extractedQuestionIds = saved.questionIds;
      usedGrokAi = saved.usedGrokAi;
    }

    const allQuestionIds = Array.from(
      new Set([...extractedQuestionIds, ...bankQuestionIds])
    );

    if (allQuestionIds.length === 0) {
      return NextResponse.json(
        {
          error:
            "Upload a PDF, Word (.docx), or CSV file containing MCQs—or select at least 1 question from the Question Bank.",
        },
        { status: 400 }
      );
    }

    const d = parsedMeta.data;
    const exam = await prisma.exam.create({
      data: {
        title: d.title,
        examType: d.examType as ExamType,
        status: ExamStatus.DRAFT,
        durationSeconds: d.durationMinutes * 60,
        maxAttempts: d.maxAttempts,
        defaultMarksPerQuestion: d.defaultMarksPerQuestion,
        negativeMarksPerWrong: d.negativeMarksPerWrong,
        floorAtZero: true,
        shuffleQuestions: true,
        shuffleOptions: true,
        createdByUserId: session.user.id,
        examQuestions: {
          create: allQuestionIds.map((qId, idx) => ({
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
      action: "EXAM_CREATED_FROM_DOCUMENT",
      entityType: "exam",
      entityId: exam.id,
      metadata: {
        title: exam.title,
        uploadedFilename,
        usedGrokAi,
        extractedAndSavedToBank: extractedQuestionIds.length,
        bankSelectedCount: bankQuestionIds.length,
        totalQuestions: allQuestionIds.length,
      },
    });

    return NextResponse.json(
      {
        message: uploadedFilename
          ? `Exam "${exam.title}" created with ${allQuestionIds.length} MCQ(s)! ${extractedQuestionIds.length} MCQ(s) were analyzed${
              usedGrokAi ? " with Grok AI" : ""
            } and saved to your Question Bank.`
          : `Exam "${exam.title}" created with ${allQuestionIds.length} question(s).`,
        exam,
        extractedCount: extractedQuestionIds.length,
        usedGrokAi,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /admin/exams/from-file POST] Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze file and create exam.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
