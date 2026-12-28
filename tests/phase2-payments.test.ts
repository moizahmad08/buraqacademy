import { describe, expect, it } from "vitest";
import {
  validateReceiptFile,
  sanitizeFilename,
  MAX_RECEIPT_FILE_BYTES,
} from "@/lib/file-validation";
import {
  formatReceiptNumber,
  parseReceiptSequence,
} from "@/lib/receipts";
import {
  adminPaymentDecisionSchema,
  receiptUploadMetadataSchema,
} from "@/lib/payment-validation";
import {
  createR2SignedGetUrl,
  buildReceiptObjectKey,
} from "@/lib/r2-storage";

describe("Phase 2 — Magic-Byte Receipt File Validation", () => {
  it("accepts genuine JPEG, PNG, WebP, and PDF files", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0, 0, 0, 0]);

    const r1 = validateReceiptFile(jpeg, "receipt.jpg");
    const r2 = validateReceiptFile(png, "receipt.png");
    const r3 = validateReceiptFile(webp, "receipt.webp");
    const r4 = validateReceiptFile(pdf, "slip.pdf");

    expect(r1.ok && r1.mimeType).toBe("image/jpeg");
    expect(r2.ok && r2.mimeType).toBe("image/png");
    expect(r3.ok && r3.mimeType).toBe("image/webp");
    expect(r4.ok && r4.mimeType).toBe("application/pdf");
  });

  it("rejects spoofed files whose bytes do not match allowed formats", () => {
    const fakeJpg = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    const res = validateReceiptFile(fakeJpg, "evil.jpg");
    expect(res.ok).toBe(false);
  });

  it("rejects empty files and files exceeding 10 MB", () => {
    expect(validateReceiptFile(new Uint8Array(0), "empty.jpg").ok).toBe(false);
    const oversized = new Uint8Array(MAX_RECEIPT_FILE_BYTES + 1);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;
    expect(validateReceiptFile(oversized, "huge.jpg").ok).toBe(false);
  });

  it("sanitizes unsafe filenames", () => {
    expect(sanitizeFilename("../../etc/passwd")).not.toContain("/");
    expect(sanitizeFilename("my receipt (1).pdf")).toBe("my_receipt_1_.pdf");
  });
});

describe("Phase 2 — Sequential Official Receipt Numbering", () => {
  it("formats and parses receipt numbers consistently", () => {
    expect(formatReceiptNumber(2026, 1)).toBe("BA-2026-00001");
    expect(formatReceiptNumber(2026, 42)).toBe("BA-2026-00042");
    expect(parseReceiptSequence("BA-2026-00042")).toBe(42);
    expect(parseReceiptSequence("invalid")).toBe(0);
  });
});

describe("Phase 2 — Payment Decision & Metadata Validation", () => {
  it("allows APPROVE without a mandatory reason", () => {
    expect(
      adminPaymentDecisionSchema.safeParse({ decision: "APPROVE" }).success
    ).toBe(true);
  });

  it("requires a reason for REJECT and WAIVE decisions", () => {
    expect(
      adminPaymentDecisionSchema.safeParse({ decision: "REJECT", reason: "" }).success
    ).toBe(false);
    expect(
      adminPaymentDecisionSchema.safeParse({ decision: "WAIVE" }).success
    ).toBe(false);
    expect(
      adminPaymentDecisionSchema.safeParse({
        decision: "REJECT",
        reason: "Receipt photo is blurry; amount is not readable.",
      }).success
    ).toBe(true);
    expect(
      adminPaymentDecisionSchema.safeParse({
        decision: "WAIVE",
        reason: "Merit scholarship approved by academy director.",
      }).success
    ).toBe(true);
  });

  it("normalizes optional transaction reference", () => {
    const parsed = receiptUploadMetadataSchema.safeParse({
      transactionRef: "   ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.transactionRef).toBeUndefined();
    }
  });
});

describe("Phase 2 — Private Cloudflare R2 Signed URLs", () => {
  it("creates a valid short-lived AWS SigV4 presigned URL", () => {
    const key = buildReceiptObjectKey("stu-1", "pay-1", "pdf");
    expect(key.startsWith("receipts/stu-1/pay-1/")).toBe(true);
    expect(key.endsWith(".pdf")).toBe(true);

    const url = createR2SignedGetUrl(
      {
        accountId: "demoaccount123",
        accessKeyId: "AKIAEXAMPLE",
        secretAccessKey: "secret-key-example",
        bucketName: "buraq-private",
      },
      key,
      120,
      new Date("2026-12-28T12:00:00.000Z")
    );

    const parsed = new URL(url);
    expect(parsed.hostname).toBe("demoaccount123.r2.cloudflarestorage.com");
    expect(parsed.pathname).toContain("/buraq-private/receipts/stu-1/pay-1/");
    expect(parsed.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("120");
    expect(parsed.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });
});
