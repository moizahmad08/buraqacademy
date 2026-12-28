import { z } from "zod";
import { inferLanguageCode, resolveTextDirection } from "./rtl";

const csvRowSchema = z.object({
  subjectCode: z.string().trim().toUpperCase().min(2).max(20),
  topicName: z.string().trim().max(120).optional().default(""),
  stemText: z.string().trim().min(5).max(4000),
  optionA: z.string().trim().min(1).max(1000),
  optionB: z.string().trim().min(1).max(1000),
  optionC: z.string().trim().min(1).max(1000),
  optionD: z.string().trim().min(1).max(1000),
  correctOption: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => ["A", "B", "C", "D"].includes(v), {
      message: "correctOption must be A, B, C, or D.",
    }),
  explanation: z.string().trim().max(4000).optional().default(""),
  sourceReference: z.string().trim().max(300).optional().default(""),
  difficulty: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .default("MEDIUM")
    .refine((v) => ["EASY", "MEDIUM", "HARD"].includes(v), {
      message: "difficulty must be EASY, MEDIUM, or HARD.",
    }),
  textDirection: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .default("AUTO")
    .refine((v) => ["LTR", "RTL", "AUTO"].includes(v), {
      message: "textDirection must be LTR, RTL, or AUTO.",
    }),
  languageCode: z.string().trim().toLowerCase().optional().default(""),
});

export interface ParsedCsvQuestionRow {
  rowNumber: number;
  subjectCode: string;
  topicName: string;
  stemText: string;
  options: {
    optionLabel: "A" | "B" | "C" | "D";
    optionText: string;
    isCorrect: boolean;
  }[];
  explanation: string | null;
  sourceReference: string | null;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  textDirection: "LTR" | "RTL" | "AUTO";
  languageCode: "en" | "ur" | "ar" | "mixed";
}

export interface CsvParseResult {
  validRows: ParsedCsvQuestionRow[];
  errors: { rowNumber: number; message: string }[];
}

/**
 * RFC-4180 compliant CSV parser with UTF-8 BOM stripping and quoted-newline support
 * so Urdu and Arabic text imports cleanly.
 */
export function parseCsvMatrix(rawCsv: string): string[][] {
  const input = rawCsv.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export function parseQuestionBulkCsv(rawCsv: string): CsvParseResult {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length < 2) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: "CSV must include a header row and at least one question row.",
        },
      ],
    };
  }

  const headers = matrix[0]!.map((h) => h.trim());
  const indexOf = (name: string) =>
    headers.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const requiredCols = [
    "subjectCode",
    "stemText",
    "optionA",
    "optionB",
    "optionC",
    "optionD",
    "correctOption",
  ];
  const missing = requiredCols.filter((c) => indexOf(c) === -1);
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: `Missing required CSV columns: ${missing.join(", ")}`,
        },
      ],
    };
  }

  const validRows: ParsedCsvQuestionRow[] = [];
  const errors: { rowNumber: number; message: string }[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const r = matrix[i]!;
    const rowNumber = i + 1;
    const get = (col: string) => {
      const idx = indexOf(col);
      return idx >= 0 ? (r[idx] ?? "").trim() : "";
    };

    const parsed = csvRowSchema.safeParse({
      subjectCode: get("subjectCode"),
      topicName: get("topicName"),
      stemText: get("stemText"),
      optionA: get("optionA"),
      optionB: get("optionB"),
      optionC: get("optionC"),
      optionD: get("optionD"),
      correctOption: get("correctOption"),
      explanation: get("explanation"),
      sourceReference: get("sourceReference"),
      difficulty: get("difficulty") || "MEDIUM",
      textDirection: get("textDirection") || "AUTO",
      languageCode: get("languageCode"),
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      errors.push({
        rowNumber,
        message: firstIssue
          ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
          : "Invalid row.",
      });
      continue;
    }

    const d = parsed.data;
    const resolvedDir =
      d.textDirection === "AUTO"
        ? resolveTextDirection("AUTO", d.stemText) === "rtl"
          ? "RTL"
          : "LTR"
        : (d.textDirection as "LTR" | "RTL");

    const lang =
      d.languageCode === "en" ||
      d.languageCode === "ur" ||
      d.languageCode === "ar" ||
      d.languageCode === "mixed"
        ? d.languageCode
        : inferLanguageCode(d.stemText);

    validRows.push({
      rowNumber,
      subjectCode: d.subjectCode,
      topicName: d.topicName,
      stemText: d.stemText,
      options: [
        { optionLabel: "A", optionText: d.optionA, isCorrect: d.correctOption === "A" },
        { optionLabel: "B", optionText: d.optionB, isCorrect: d.correctOption === "B" },
        { optionLabel: "C", optionText: d.optionC, isCorrect: d.correctOption === "C" },
        { optionLabel: "D", optionText: d.optionD, isCorrect: d.correctOption === "D" },
      ],
      explanation: d.explanation || null,
      sourceReference: d.sourceReference || null,
      difficulty: d.difficulty as "EASY" | "MEDIUM" | "HARD",
      textDirection: resolvedDir,
      languageCode: lang,
    });
  }

  return { validRows, errors };
}

export const SAMPLE_QUESTION_CSV_TEMPLATE = [
  "subjectCode,topicName,stemText,optionA,optionB,optionC,optionD,correctOption,explanation,sourceReference,difficulty,textDirection,languageCode",
  'PED,Assessment,"Which assessment is conducted during instruction to guide learning?",Summative,Formative,Diagnostic only,Placement,B,"Formative assessment provides ongoing feedback during teaching.","KP B.Ed Curriculum Unit 4",EASY,LTR,en',
  'URDU,Grammar,"اردو قواعد کے مطابق وہ اسم جو کسی خاص شخص، جگہ یا چیز کا نام ہو کیا کہلاتا ہے؟",اسم نکرہ,اسم معرفہ,اسم ضمیر,اسم صفت,B,"اسم معرفہ کسی خاص شخص، جگہ یا چیز کے نام کو کہتے ہیں۔","KP Textbook Urdu Grade 8",EASY,RTL,ur',
].join("\n");
