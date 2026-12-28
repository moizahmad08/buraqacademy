import { z } from "zod";

export const createExamSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Exam title must be at least 3 characters.")
    .max(200),
  courseId: z.string().uuid().optional().nullable(),
  examType: z
    .enum(["DEMO", "DAILY_QUIZ", "WEEKLY_TEST", "MOCK_EXAM", "FULL_CBT"])
    .default("MOCK_EXAM"),
  durationMinutes: z
    .number()
    .int()
    .min(1, "Duration must be at least 1 minute.")
    .max(360, "Maximum duration is 360 minutes."),
  opensAt: z.string().datetime().optional().nullable(),
  closesAt: z.string().datetime().optional().nullable(),
  maxAttempts: z.number().int().min(1).max(20).default(1),
  defaultMarksPerQuestion: z.number().min(0.25).max(100).default(1),
  negativeMarksPerWrong: z.number().min(0).max(50).default(0),
  floorAtZero: z.boolean().default(true),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
  questionIds: z
    .array(z.string().uuid())
    .min(1, "Select at least 1 approved question for the exam.")
    .max(300),
});

export const examStatusActionSchema = z.object({
  action: z.enum([
    "PUBLISH",
    "REVERT_DRAFT",
    "CLOSE",
    "PUBLISH_RESULTS",
    "RELEASE_REVIEW",
  ]),
  reason: z.string().trim().max(500).optional(),
});

export const autosaveAnswerSchema = z.object({
  examQuestionId: z.string().uuid(),
  selectedOptionId: z.string().uuid().nullable(),
  isMarkedForReview: z.boolean().optional().default(false),
  clientSeq: z.number().int().min(0).default(0),
});

export const examEventSchema = z.object({
  eventType: z.enum([
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "FULLSCREEN_EXIT",
    "COPY_ATTEMPT",
    "RECONNECTED",
  ]),
  metadata: z.record(z.unknown()).optional(),
});

export const keyCorrectionSchema = z.object({
  questionId: z.string().uuid(),
  newCorrectOptionId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(5, "A detailed audit reason is required to correct an answer key.")
    .max(500),
});
