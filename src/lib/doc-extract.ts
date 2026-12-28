import { inflateRawSync } from "zlib";
import { extractText } from "unpdf";

export const MAX_MCQ_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export type SupportedMcqFileKind = "pdf" | "docx" | "csv" | "txt";

export function detectMcqFileKind(
  filename: string,
  bytes: Uint8Array
): SupportedMcqFileKind | null {
  const lower = filename.toLowerCase();

  // Check magic bytes for PDF ("%PDF-")
  if (
    lower.endsWith(".pdf") ||
    (bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d)
  ) {
    return "pdf";
  }

  // Check ZIP magic bytes ("PK\x03\x04") + .docx extension
  if (
    lower.endsWith(".docx") &&
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return "docx";
  }

  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".txt")) return "txt";
  return null;
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    );
}

/**
 * Extracts UTF-8 text from a Word (.docx) archive by reading `word/document.xml`
 * directly via Node's built-in `zlib` (no external zip library required).
 */
export function extractTextFromDocxBytes(bytes: Uint8Array): string {
  const buf = Buffer.from(bytes);

  // Locate ZIP End of Central Directory (EOCD: 0x06054b50)
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid Word (.docx) file: ZIP directory not found.");
  }

  const centralDirSize = buf.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = buf.readUInt32LE(eocdOffset + 16);
  let cursor = centralDirOffset;
  const end = centralDirOffset + centralDirSize;

  while (cursor < end) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const fileNameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const entryName = buf
      .subarray(cursor + 46, cursor + 46 + fileNameLen)
      .toString("utf8");

    if (entryName === "word/document.xml") {
      const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedData = buf.subarray(
        dataStart,
        dataStart + compressedSize
      );

      const xmlBuffer =
        compressionMethod === 0
          ? compressedData
          : compressionMethod === 8
            ? inflateRawSync(compressedData)
            : null;

      if (!xmlBuffer) {
        throw new Error("Unsupported compression method in Word (.docx) file.");
      }

      const xml = xmlBuffer.toString("utf8");
      const text = xml
        .replace(/<\/w:p>/g, "\n")
        .replace(/<w:br\s*\/?>/g, "\n")
        .replace(/<w:tab\s*\/?>/g, " ")
        .replace(/<[^>]+>/g, "");

      return decodeXmlEntities(text)
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }

    cursor += 46 + fileNameLen + extraLen + commentLen;
  }

  throw new Error("Could not find word/document.xml inside Word (.docx) file.");
}

export async function extractDocumentText(params: {
  filename: string;
  bytes: Uint8Array;
}): Promise<{ kind: SupportedMcqFileKind; text: string }> {
  if (params.bytes.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (params.bytes.length > MAX_MCQ_UPLOAD_BYTES) {
    throw new Error("File is too large. Maximum allowed size is 15 MB.");
  }

  const kind = detectMcqFileKind(params.filename, params.bytes);
  if (!kind) {
    throw new Error(
      "Unsupported file type. Please upload a PDF (.pdf), Word (.docx), CSV (.csv), or TXT (.txt) file."
    );
  }

  if (kind === "pdf") {
    const result = await extractText(new Uint8Array(params.bytes), {
      mergePages: true,
    });
    const text = (Array.isArray(result.text) ? result.text.join("\n") : result.text).trim();
    if (!text) {
      throw new Error(
        "No selectable text found in this PDF. If it is a scanned image PDF, please upload a text-based PDF, Word (.docx), or CSV file."
      );
    }
    return { kind, text };
  }

  if (kind === "docx") {
    const text = extractTextFromDocxBytes(params.bytes);
    if (!text) {
      throw new Error("No readable text found inside the Word (.docx) file.");
    }
    return { kind, text };
  }

  const text = new TextDecoder("utf-8").decode(params.bytes).replace(/^\uFEFF/, "").trim();
  if (!text) {
    throw new Error("Uploaded text/CSV file is empty.");
  }
  return { kind, text };
}
