import { describe, expect, it } from "vitest";
import {
  hasRtlScript,
  resolveTextDirection,
  inferLanguageCode,
} from "@/lib/rtl";
import {
  upsertQuestionSchema,
  createSubjectSchema,
} from "@/lib/question-validation";
import {
  parseQuestionBulkCsv,
  SAMPLE_QUESTION_CSV_TEMPLATE,
} from "@/lib/question-csv";

describe("Phase 4 — Urdu & Arabic RTL Detection", () => {
  it("detects Urdu and Arabic RTL scripts vs English LTR", () => {
    expect(hasRtlScript("Which assessment is formative?")).toBe(false);
    expect(hasRtlScript("اردو قواعد کے مطابق اسم معرفہ کیا ہے؟")).toBe(true);
    expect(hasRtlScript("ما هو الركن الثاني من أركان الإسلام؟")).toBe(true);
  });

  it("resolves AUTO, LTR, and RTL direction accurately", () => {
    expect(resolveTextDirection("AUTO", "اردو زبان")).toBe("rtl");
    expect(resolveTextDirection("AUTO", "English text")).toBe("ltr");
    expect(resolveTextDirection("RTL", "English override")).toBe("rtl");
    expect(resolveTextDirection("LTR", "اردو override")).toBe("ltr");
  });

  it("infers en, ur, and ar language codes", () => {
    expect(inferLanguageCode("General Science question")).toBe("en");
    expect(inferLanguageCode("اردو قواعد کے مطابق صحیح جواب منتخب کریں")).toBe("ur");
    expect(inferLanguageCode("ما هو كتاب الله المنزل على نبيه؟")).toBe("ar");
  });
});

describe("Phase 4 — Question & Subject Zod Validation", () => {
  it("enforces uppercase subject codes", () => {
    const ok = createSubjectSchema.safeParse({
      name: "Urdu Grammar",
      code: "urdu",
      defaultDirection: "RTL",
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.code).toBe("URDU");
  });

  it("requires exactly one correct option on a question", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";

    const twoCorrect = upsertQuestionSchema.safeParse({
      subjectId: validUuid,
      stemText: "Sample valid question stem?",
      options: [
        { optionLabel: "A", optionText: "One", isCorrect: true },
        { optionLabel: "B", optionText: "Two", isCorrect: true },
      ],
    });
    expect(twoCorrect.success).toBe(false);

    const zeroCorrect = upsertQuestionSchema.safeParse({
      subjectId: validUuid,
      stemText: "Sample valid question stem?",
      options: [
        { optionLabel: "A", optionText: "One", isCorrect: false },
        { optionLabel: "B", optionText: "Two", isCorrect: false },
      ],
    });
    expect(zeroCorrect.success).toBe(false);

    const oneCorrect = upsertQuestionSchema.safeParse({
      subjectId: validUuid,
      stemText: "Sample valid question stem?",
      options: [
        { optionLabel: "A", optionText: "One", isCorrect: false },
        { optionLabel: "B", optionText: "Two", isCorrect: true },
      ],
    });
    expect(oneCorrect.success).toBe(true);
  });
});

describe("Phase 4 — UTF-8 CSV Bulk Question Import", () => {
  it("parses the built-in English + Urdu RTL CSV template with zero errors", () => {
    const result = parseQuestionBulkCsv("\uFEFF" + SAMPLE_QUESTION_CSV_TEMPLATE);
    expect(result.errors).toHaveLength(0);
    expect(result.validRows).toHaveLength(2);

    const english = result.validRows[0]!;
    const urdu = result.validRows[1]!;

    expect(english.subjectCode).toBe("PED");
    expect(english.textDirection).toBe("LTR");
    expect(english.options.find((o) => o.isCorrect)?.optionLabel).toBe("B");

    expect(urdu.subjectCode).toBe("URDU");
    expect(urdu.textDirection).toBe("RTL");
    expect(urdu.languageCode).toBe("ur");
    expect(urdu.stemText).toContain("اردو قواعد");
  });

  it("reports row-level validation errors without crashing valid rows", () => {
    const mixedCsv = [
      "subjectCode,topicName,stemText,optionA,optionB,optionC,optionD,correctOption",
      "PED,Intro,Valid question stem here?,A1,B1,C1,D1,A",
      "PED,Intro,Bad,A1,B1,C1,D1,Z",
    ].join("\n");

    const result = parseQuestionBulkCsv(mixedCsv);
    expect(result.validRows).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.rowNumber).toBe(3);
  });
});
