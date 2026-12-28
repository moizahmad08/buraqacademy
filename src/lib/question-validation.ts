import { z } from "zod";

export const createSubjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Subject name must be at least 2 characters.")
    .max(100),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,20}$/, "Code must be 2-20 uppercase letters, digits, _ or -."),
  defaultDirection: z.enum(["LTR", "RTL", "AUTO"]).default("LTR"),
});

export const createTopicSchema = z.object({
  subjectId: z.string().uuid("Select a valid subject."),
  name: z
    .string()
    .trim()
    .min(2, "Topic name must be at least 2 characters.")
    .max(120),
});

export const questionOptionInputSchema = z.object({
  optionLabel: z.string().trim().min(1).max(4),
  optionText: z
    .string()
    .trim()
    .min(1, "Option text cannot be empty.")
    .max(1000),
  isCorrect: z.boolean(),
});

export const upsertQuestionSchema = z
  .object({
    subjectId: z.string().uuid("Select a valid subject."),
    topicId: z.string().uuid().optional().nullable(),
    stemText: z
      .string()
      .trim()
      .min(5, "Question text must be at least 5 characters.")
      .max(4000),
    textDirection: z.enum(["LTR", "RTL", "AUTO"]).default("AUTO"),
    languageCode: z.enum(["en", "ur", "ar", "mixed"]).default("en"),
    explanation: z
      .string()
      .trim()
      .max(4000)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    sourceReference: z
      .string()
      .trim()
      .max(300)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
    options: z
      .array(questionOptionInputSchema)
      .min(2, "Provide at least 2 options.")
      .max(6, "Maximum 6 options allowed."),
  })
  .superRefine((data, ctx) => {
    const correctCount = data.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Exactly one option must be marked as the correct answer.",
      });
    }
  });

export type UpsertQuestionInput = z.infer<typeof upsertQuestionSchema>;

export const reviewQuestionActionSchema = z.object({
  action: z.enum(["SUBMIT_REVIEW", "APPROVE", "RETURN_DRAFT", "ARCHIVE"]),
  reason: z.string().trim().max(500).optional(),
});
