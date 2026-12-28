import { ReviewStatus, TextDirection } from "@prisma/client";
import { prisma } from "./prisma";
import { extractDocumentText } from "./doc-extract";
import { parseQuestionBulkCsv } from "./question-csv";
import { analyzeMcqsWithGrok, type ExtractedMcq } from "./grok-mcq-parser";

export interface ParseAndSaveResult {
  questionIds: string[];
  importedCount: number;
  usedGrokAi: boolean;
  fileKind: string;
}

/**
 * Extracts MCQs from an uploaded PDF, Word (.docx), CSV, or TXT file—using fast
 * deterministic CSV parsing for standard CSV templates and xAI Grok AI for PDFs,
 * Word documents, or unstructured CSV/TXT files—and saves every MCQ into the
 * Question Bank.
 */
export async function parseAndSaveMcqDocument(params: {
  filename: string;
  bytes: Uint8Array;
  actorUserId: string;
  targetReviewStatus: ReviewStatus;
  defaultSubjectId?: string | null;
}): Promise<ParseAndSaveResult> {
  const subjects = await prisma.subject.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, code: true },
  });

  // Ensure at least one fallback subject exists
  let fallbackSubject =
    (params.defaultSubjectId
      ? subjects.find((s) => s.id === params.defaultSubjectId)
      : undefined) ?? subjects[0];

  if (!fallbackSubject) {
    const created = await prisma.subject.create({
      data: {
        name: "General",
        code: "GEN",
        defaultDirection: TextDirection.LTR,
      },
      select: { id: true, code: true },
    });
    subjects.push(created);
    fallbackSubject = created;
  }

  const subjectByCode = new Map(subjects.map((s) => [s.code, s.id]));
  const availableCodes = subjects.map((s) => s.code);

  const { kind, text } = await extractDocumentText({
    filename: params.filename,
    bytes: params.bytes,
  });

  let mcqs: ExtractedMcq[] = [];
  let usedGrokAi = false;

  // Fast deterministic path for standard CSV template
  if (kind === "csv") {
    const csvParsed = parseQuestionBulkCsv(text);
    if (csvParsed.validRows.length > 0) {
      mcqs = csvParsed.validRows.map((r) => ({
        stemText: r.stemText,
        options: r.options,
        explanation: r.explanation,
        sourceReference:
          r.sourceReference || `Imported from CSV ${params.filename}`,
        subjectCode: subjectByCode.has(r.subjectCode)
          ? r.subjectCode
          : fallbackSubject.code,
        topicName: r.topicName,
        difficulty: r.difficulty,
        textDirection: r.textDirection === "RTL" ? "RTL" : "LTR",
        languageCode: r.languageCode,
      }));
    }
  }

  // Use xAI Grok AI for PDF, Word (.docx), TXT, or non-standard CSV
  if (mcqs.length === 0) {
    usedGrokAi = true;
    mcqs = await analyzeMcqsWithGrok({
      rawText: text,
      sourceFilename: params.filename,
      availableSubjectCodes: availableCodes,
      fallbackSubjectCode: fallbackSubject.code,
    });
  }

  if (mcqs.length === 0) {
    throw new Error(
      "Could not extract any valid MCQs from the uploaded file. Please check the file content and try again."
    );
  }

  const now = new Date();
  const questionIds = await prisma.$transaction(async (tx) => {
    const createdIds: string[] = [];

    for (const q of mcqs) {
      const subjectId =
        subjectByCode.get(q.subjectCode) ?? fallbackSubject.id;
      let topicId: string | null = null;

      if (q.topicName) {
        const existingTopic = await tx.topic.findFirst({
          where: { subjectId, name: q.topicName },
          select: { id: true },
        });
        if (existingTopic) {
          topicId = existingTopic.id;
        } else {
          const createdTopic = await tx.topic.create({
            data: { subjectId, name: q.topicName },
            select: { id: true },
          });
          topicId = createdTopic.id;
        }
      }

      const created = await tx.question.create({
        data: {
          subjectId,
          topicId,
          stemText: q.stemText,
          textDirection: q.textDirection,
          languageCode: q.languageCode,
          explanation: q.explanation,
          sourceReference: q.sourceReference,
          difficulty: q.difficulty,
          reviewStatus: params.targetReviewStatus,
          createdByUserId: params.actorUserId,
          approvedByUserId:
            params.targetReviewStatus === ReviewStatus.APPROVED
              ? params.actorUserId
              : null,
          approvedAt:
            params.targetReviewStatus === ReviewStatus.APPROVED ? now : null,
          options: {
            create: q.options.map((opt, idx) => ({
              optionLabel: opt.optionLabel,
              optionText: opt.optionText,
              isCorrect: opt.isCorrect,
              sortOrder: idx,
            })),
          },
        },
        select: { id: true },
      });

      createdIds.push(created.id);
    }

    return createdIds;
  });

  return {
    questionIds,
    importedCount: questionIds.length,
    usedGrokAi,
    fileKind: kind,
  };
}
