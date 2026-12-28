import { z } from "zod";
import { normalizePhoneNumber } from "./phone";

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  phone: z
    .string()
    .trim()
    .refine((val) => normalizePhoneNumber(val) !== null, {
      message: "Enter a valid mobile number (e.g., 03001234567 or +923001234567).",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(128, "Password must be 128 characters or fewer."),
  courseSlug: z.string().trim().min(1).max(120).optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your phone number or email address.")
    .max(255),
  password: z.string().min(1, "Enter your password.").max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;
