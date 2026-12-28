import { z } from "zod";

export const adminStudentActionSchema = z
  .object({
    action: z.enum([
      "END_SESSIONS",
      "CLEAR_EXAM_LOCK",
      "SUSPEND",
      "UNSUSPEND",
      "RESET_PASSWORD",
      "CLEAR_SUSPICIOUS_FLAG",
    ]),
    reason: z
      .string()
      .trim()
      .max(500, "Reason must be 500 characters or fewer.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    const requiresReason =
      data.action === "SUSPEND" ||
      data.action === "UNSUSPEND" ||
      data.action === "RESET_PASSWORD" ||
      data.action === "CLEAR_SUSPICIOUS_FLAG";

    if (requiresReason && (!data.reason || data.reason.length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "A clear audit reason (at least 3 characters) is required.",
      });
    }
  });

export type AdminStudentActionInput = z.infer<typeof adminStudentActionSchema>;
