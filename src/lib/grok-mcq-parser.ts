import { z } from "zod";
import { inferLanguageCode, resolveTextDirection } from "./rtl";

const grokMcqItemSchema = z.object({
  stemText: z.string().trim().min(5).max(4000),
  optionA: z.string().trim().min(1).max(1000),
  optionB: z.string().trim().min(1).max(1000),
  optionC: z.string().trim().min(1).max(1000),
  optionD: z.string().trim().min(1).max(1000),
  correctOption: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v.replace(/[^A-D]/g, "").slice(0, 1))
    .refine((v) => ["A", "B", "C", "D"].includes(v), {
      message: "correctOption must be A, B, C, or D",
    }),
  explanation: z.string().trim().max(4000).optional().default(""),
  subjectCode: z.string().trim().toUpperCase().optional().default(""),
  topicName: z.string().trim().max(120).optional().default(""),
  difficulty: z
    .enum(["EASY", "MEDIUM", "HARD"])
    .optional()
    .default("MEDIUM"),
});

const grokResponseSchema = z.object({
  questions: z.array(grokMcqItemSchema),
});

export interface ExtractedMcq {
  stemText: string;
  options: {
    optionLabel: "A" | "B" | "C" | "D";
    optionText: string;
    isCorrect: boolean;
  }[];
  explanation: string | null;
  sourceReference: string;
  subjectCode: string;
  topicName: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  textDirection: "LTR" | "RTL";
  languageCode: "en" | "ur" | "ar" | "mixed";
}

/**
 * Splits long document text into clean ~10,000-char chunks along line boundaries
 * so Grok extracts every MCQ accurately without truncation.
 */
export function chunkDocumentText(text: string, maxChunkChars = 10000): string[] {
  if (text.length <= maxChunkChars) return [text];

  const lines = text.split("\n");
  const chunks: string[] = [];
  let current = "";

  for (const line of lines) {
    if (current.length + line.length + 1 > maxChunkChars && current.length > 0) {
      chunks.push(current.trim());
      current = line;
    } else {
      current += (current ? "\n" : "") + line;
    }
  }
  if (current.trim().length > 0) {
    chunks.push(current.trim());
  }
  return chunks;
}

/**
 * Calls the xAI Grok API to analyze raw text extracted from a PDF, Word (.docx),
 * or unstructured CSV/TXT file and return structured, Zod-validated MCQs.
 */
export async function analyzeMcqsWithGrok(params: {
  rawText: string;
  sourceFilename: string;
  availableSubjectCodes: string[];
  fallbackSubjectCode: string;
}): Promise<ExtractedMcq[]> {
  const apiKey = process.env.XAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "XAI_API_KEY is not configured in .env. Add your xAI Grok API key to analyze PDF/Word files."
    );
  }

  const model = process.env.XAI_MODEL?.trim() || "grok-3-mini";
  const chunks = chunkDocumentText(params.rawText, 10000);
  const subjectList = params.availableSubjectCodes.join(", ") || "PED, ENG, SCI, MATH, PKST, URDU, ISL";

  const extracted: ExtractedMcq[] = [];
  const seenStems = new Set<string>();

  for (const chunk of chunks) {
    const systemPrompt = [
      "You are an expert ETEA teaching-exam MCQ extraction engine for Buraq Academy.",
      "Extract EVERY multiple-choice question from the provided document text into strict JSON.",
      "Rules:",
      "- Return ONLY a JSON object with shape: { \"questions\": [ { \"stemText\", \"optionA\", \"optionB\", \"optionC\", \"optionD\", \"correctOption\", \"explanation\", \"subjectCode\", \"topicName\", \"difficulty\" } ] }.",
      "- Preserve Urdu and Arabic text verbatim without translating it.",
      "- Remove leading question numbers (like '1.' or 'Q1:') from stemText and option letters (like '(A)' or 'a)') from optionA..optionD.",
      `- Pick subjectCode from [${subjectList}] (default to "${params.fallbackSubjectCode}" if unsure).`,
      "- correctOption MUST be one of \"A\", \"B\", \"C\", or \"D\". Use the document's answer key if present; otherwise determine the factually correct answer.",
      "- Provide a concise 1-sentence explanation for each question.",
      "- difficulty must be \"EASY\", \"MEDIUM\", or \"HARD\".",
    ].join("\n");

    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Extract all MCQs from "${params.sourceFilename}":\n\n${chunk}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Grok API error (${res.status}): ${errBody.slice(0, 300)}`);
    }

    const payload = await res.json();
    const content: string | undefined = payload?.choices?.[0]?.message?.content;
    if (!content) continue;

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(content);
    } catch {
      // Strip accidental markdown fences if any
      const cleaned = content
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      rawJson = JSON.parse(cleaned);
    }

    const parsed = grokResponseSchema.safeParse(rawJson);
    if (!parsed.success) continue;

    for (const q of parsed.data.questions) {
      const normalizedStem = q.stemText.toLowerCase();
      if (seenStems.has(normalizedStem)) continue;
      seenStems.add(normalizedStem);

      const dir =
        resolveTextDirection("AUTO", q.stemText) === "rtl" ? "RTL" : "LTR";
      const lang = inferLanguageCode(q.stemText);
      const validCode = params.availableSubjectCodes.includes(q.subjectCode)
        ? q.subjectCode
        : params.fallbackSubjectCode;

      extracted.push({
        stemText: q.stemText,
        options: [
          { optionLabel: "A", optionText: q.optionA, isCorrect: q.correctOption === "A" },
          { optionLabel: "B", optionText: q.optionB, isCorrect: q.correctOption === "B" },
          { optionLabel: "C", optionText: q.optionC, isCorrect: q.correctOption === "C" },
          { optionLabel: "D", optionText: q.optionD, isCorrect: q.correctOption === "D" },
        ],
        explanation: q.explanation || null,
        sourceReference: `Imported via Grok AI from ${params.sourceFilename}`,
        subjectCode: validCode,
        topicName: q.topicName || "",
        difficulty: q.difficulty,
        textDirection: dir,
        languageCode: lang,
      });
    }
  }

  return extracted;
}
