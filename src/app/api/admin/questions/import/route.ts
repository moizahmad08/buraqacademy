import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { parseAndSaveMcqDocument } from "@/lib/mcq-bank-saver";
import { writeAuditLog } from "@/lib/audit";

/**
 * Imports MCQs into the Question Bank from PDF (.pdf), Word (.docx),
 * CSV (.csv), or TXT (.txt) files — using xAI Grok AI to analyze PDF/Word
 * documents and extract structured English & Urdu/Arabic RTL MCQs.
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
        { error: "Upload a PDF, Word (.docx), CSV, or TXT file using multipart/form-data." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Please choose a PDF, Word (.docx), or CSV file to analyze." },
        { status: 400 }
      );
    }

    const autoApprove = formData.get("autoApprove") === "true";
    const defaultSubjectId =
      typeof formData.get("defaultSubjectId") === "string" &&
      String(formData.get("defaultSubjectId")).trim().length > 0
        ? String(formData.get("defaultSubjectId")).trim()
        : null;

    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    const result = await parseAndSaveMcqDocument({
      filename: fileEntry.name,
      bytes,
      actorUserId: session.user.id,
      targetReviewStatus: autoApprove
        ? ReviewStatus.APPROVED
        : ReviewStatus.IN_REVIEW,
      defaultSubjectId,
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "QUESTIONS_DOCUMENT_IMPORTED",
      entityType: "question_batch",
      entityId: session.user.id,
      metadata: {
        filename: fileEntry.name,
        fileKind: result.fileKind,
        usedGrokAi: result.usedGrokAi,
        importedCount: result.importedCount,
        reviewStatus: autoApprove ? "APPROVED" : "IN_REVIEW",
      },
    });

    return NextResponse.json(
      {
        message: `Extracted and saved ${result.importedCount} MCQ(s) from ${fileEntry.name}${
          result.usedGrokAi ? " using Grok AI" : ""
        } (${autoApprove ? "Approved" : "In Review"}).`,
        importedCount: result.importedCount,
        usedGrokAi: result.usedGrokAi,
        questionIds: result.questionIds,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /admin/questions/import POST] Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze and import MCQs from file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
