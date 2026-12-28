export const MAX_RECEIPT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export type AllowedReceiptMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf";

export interface ValidatedReceiptFile {
  ok: true;
  mimeType: AllowedReceiptMime;
  extension: "jpg" | "png" | "webp" | "pdf";
  sanitizedFilename: string;
  sizeBytes: number;
}

export interface InvalidReceiptFile {
  ok: false;
  error: string;
}

/**
 * Inspects file magic bytes (never trusts client-supplied MIME header alone)
 * to verify the uploaded receipt is a genuine JPEG, PNG, WebP, or PDF.
 */
export function detectMimeFromMagicBytes(
  bytes: Uint8Array
): { mimeType: AllowedReceiptMime; extension: "jpg" | "png" | "webp" | "pdf" } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mimeType: "image/png", extension: "png" };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: "image/webp", extension: "webp" };
  }

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { mimeType: "application/pdf", extension: "pdf" };
  }

  return null;
}

export function sanitizeFilename(originalName: string): string {
  const base = originalName
    .replace(/[/\\]/g, "_")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 100);
  return base || "receipt";
}

export function validateReceiptFile(
  bytes: Uint8Array,
  originalFilename: string
): ValidatedReceiptFile | InvalidReceiptFile {
  if (bytes.length === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (bytes.length > MAX_RECEIPT_FILE_BYTES) {
    return {
      ok: false,
      error: "Receipt file is too large. Maximum allowed size is 10 MB.",
    };
  }

  const detected = detectMimeFromMagicBytes(bytes);
  if (!detected) {
    return {
      ok: false,
      error:
        "Unsupported file format. Upload a clear JPG, PNG, WebP photo, or PDF receipt.",
    };
  }

  return {
    ok: true,
    mimeType: detected.mimeType,
    extension: detected.extension,
    sanitizedFilename: sanitizeFilename(originalFilename),
    sizeBytes: bytes.length,
  };
}
