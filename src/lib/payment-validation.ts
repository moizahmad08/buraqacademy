import { z } from "zod";

export const receiptUploadMetadataSchema = z.object({
  courseSlug: z.string().trim().min(1).max(120).optional(),
  transactionRef: z
    .string()
    .trim()
    .max(120, "Transaction reference must be 120 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export const adminPaymentDecisionSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT", "WAIVE"]),
    reason: z
      .string()
      .trim()
      .max(500, "Reason must be 500 characters or fewer.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.decision === "REJECT" || data.decision === "WAIVE") &&
      (!data.reason || data.reason.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message:
          data.decision === "REJECT"
            ? "A clear rejection reason is required so the student can upload a corrected receipt."
            : "A recorded reason is required when granting an admin waiver.",
      });
    }
  });

export type AdminPaymentDecisionInput = z.infer<
  typeof adminPaymentDecisionSchema
>;
