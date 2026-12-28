import { describe, expect, it, beforeEach } from "vitest";
import { normalizePhoneNumber, isPhoneLike } from "@/lib/phone";
import { hashPassword, verifyPassword } from "@/lib/password";
import { signupSchema, loginSchema } from "@/lib/validation";
import {
  canAccessAdminPanel,
  canAccessPaidStudentPortal,
  canViewPaymentReceipts,
  getPostLoginRedirectPath,
} from "@/lib/rbac";
import { checkRateLimit, clearRateLimitStore } from "@/lib/rate-limit";

describe("Phase 1 — Phone Normalization", () => {
  it("normalizes Pakistani local and international formats to identical E.164", () => {
    expect(normalizePhoneNumber("03001234567")).toBe("+923001234567");
    expect(normalizePhoneNumber("0300 123 4567")).toBe("+923001234567");
    expect(normalizePhoneNumber("+923001234567")).toBe("+923001234567");
    expect(normalizePhoneNumber("00923001234567")).toBe("+923001234567");
  });

  it("rejects invalid phone numbers", () => {
    expect(normalizePhoneNumber("123")).toBeNull();
    expect(normalizePhoneNumber("not-a-phone")).toBeNull();
    expect(normalizePhoneNumber("")).toBeNull();
  });

  it("distinguishes phone identifiers from emails", () => {
    expect(isPhoneLike("03001234567")).toBe(true);
    expect(isPhoneLike("+92 300 1234567")).toBe(true);
    expect(isPhoneLike("student@buraq.edu.pk")).toBe(false);
  });
});

describe("Phase 1 — Password Hashing", () => {
  it("hashes with random salt and verifies securely", async () => {
    const hash1 = await hashPassword("StrongPass!2026");
    const hash2 = await hashPassword("StrongPass!2026");

    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword("StrongPass!2026", hash1)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash1)).toBe(false);
    expect(await verifyPassword("StrongPass!2026", "malformed")).toBe(false);
  });
});

describe("Phase 1 — Zod Input Validation", () => {
  it("accepts valid student signup input", () => {
    const result = signupSchema.safeParse({
      fullName: "Ahmad Khan",
      phone: "03001234567",
      email: "Ahmad@Example.com",
      password: "Password123!",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("ahmad@example.com");
    }
  });

  it("rejects weak password and invalid phone on signup", () => {
    const result = signupSchema.safeParse({
      fullName: "A",
      phone: "1234",
      email: "bad-email",
      password: "123",
    });
    expect(result.success).toBe(false);
  });

  it("validates login schema", () => {
    expect(
      loginSchema.safeParse({
        identifier: "03001234567",
        password: "Password123!",
      }).success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ identifier: "", password: "" }).success
    ).toBe(false);
  });
});

describe("Phase 1 — Server-Side RBAC & Account Gating", () => {
  it("blocks unapproved students from paid student portal", () => {
    expect(
      canAccessPaidStudentPortal({
        role: "STUDENT",
        accountStatus: "PENDING_PAYMENT",
      })
    ).toBe(false);
    expect(
      canAccessPaidStudentPortal({
        role: "STUDENT",
        accountStatus: "PENDING_APPROVAL",
      })
    ).toBe(false);
    expect(
      canAccessPaidStudentPortal({
        role: "STUDENT",
        accountStatus: "REJECTED",
      })
    ).toBe(false);
    expect(
      canAccessPaidStudentPortal({
        role: "STUDENT",
        accountStatus: "SUSPENDED",
      })
    ).toBe(false);
    expect(
      canAccessPaidStudentPortal({
        role: "STUDENT",
        accountStatus: "ACTIVE",
      })
    ).toBe(true);
  });

  it("refuses teachers and students from opening the admin panel", () => {
    expect(
      canAccessAdminPanel({ role: "STUDENT", accountStatus: "ACTIVE" })
    ).toBe(false);
    expect(
      canAccessAdminPanel({ role: "TEACHER", accountStatus: "ACTIVE" })
    ).toBe(false);
    expect(
      canAccessAdminPanel({ role: "FINANCE", accountStatus: "ACTIVE" })
    ).toBe(false);
    expect(
      canAccessAdminPanel({ role: "ADMIN", accountStatus: "SUSPENDED" })
    ).toBe(false);
    expect(
      canAccessAdminPanel({ role: "ADMIN", accountStatus: "ACTIVE" })
    ).toBe(true);
  });

  it("restricts private payment receipts to authorized staff only", () => {
    expect(
      canViewPaymentReceipts({ role: "ADMIN", accountStatus: "ACTIVE" })
    ).toBe(true);
    expect(
      canViewPaymentReceipts({ role: "FINANCE", accountStatus: "ACTIVE" })
    ).toBe(true);
    expect(
      canViewPaymentReceipts({ role: "TEACHER", accountStatus: "ACTIVE" })
    ).toBe(false);
    expect(
      canViewPaymentReceipts({ role: "STUDENT", accountStatus: "ACTIVE" })
    ).toBe(false);
  });

  it("routes users to the right destination after login", () => {
    expect(
      getPostLoginRedirectPath({ role: "ADMIN", accountStatus: "ACTIVE" })
    ).toBe("/admin");
    expect(
      getPostLoginRedirectPath({ role: "STUDENT", accountStatus: "ACTIVE" })
    ).toBe("/portal");
    expect(
      getPostLoginRedirectPath({
        role: "STUDENT",
        accountStatus: "PENDING_PAYMENT",
      })
    ).toBe("/payment-status");
  });
});

describe("Phase 1 — Auth Rate Limiting", () => {
  beforeEach(() => {
    clearRateLimitStore();
  });

  it("blocks requests exceeding the window limit", () => {
    const key = "login:127.0.0.1";
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});
