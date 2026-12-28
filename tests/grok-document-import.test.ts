import { describe, expect, it } from "vitest";
import { detectMcqFileKind } from "@/lib/doc-extract";
import { chunkDocumentText } from "@/lib/grok-mcq-parser";

describe("Grok AI Document Extraction Helpers", () => {
  it("detects PDF, DOCX, CSV, and TXT files safely and rejects unsupported types", () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0]);
    const txtBytes = new TextEncoder().encode("Q1. Sample question");

    expect(detectMcqFileKind("etea-mock.pdf", pdfBytes)).toBe("pdf");
    expect(detectMcqFileKind("paper.docx", zipBytes)).toBe("docx");
    expect(detectMcqFileKind("questions.csv", txtBytes)).toBe("csv");
    expect(detectMcqFileKind("notes.txt", txtBytes)).toBe("txt");
    expect(detectMcqFileKind("malware.exe", txtBytes)).toBeNull();
    expect(detectMcqFileKind("fake.docx", txtBytes)).toBeNull();
  });

  it("chunks large documents cleanly along line boundaries", () => {
    const lines = Array.from({ length: 50 }, (_, i) => `Q${i + 1}. Sample question line text here.`);
    const text = lines.join("\n");
    const chunks = chunkDocumentText(text, 300);

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.join("\n")).toBe(text);
  });
});
