import type { Prisma } from "@prisma/client";

/**
 * Formats an official sequential receipt number, e.g., "BA-2026-00001".
 */
export function formatReceiptNumber(year: number, sequence: number): string {
  const padded = String(Math.max(1, sequence)).padStart(5, "0");
  return `BA-${year}-${padded}`;
}

/**
 * Parses the numeric sequence from an existing receipt number ("BA-2026-00042" -> 42).
 */
export function parseReceiptSequence(receiptNumber: string): number {
  const parts = receiptNumber.split("-");
  const last = parts[parts.length - 1];
  const parsed = Number.parseInt(last ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Generates the next sequential receipt number for the current year inside a DB transaction.
 */
export async function generateNextReceiptNumber(
  tx: Prisma.TransactionClient,
  now = new Date()
): Promise<string> {
  const year = now.getFullYear();
  const prefix = `BA-${year}-`;

  const latest = await tx.receipt.findFirst({
    where: {
      receiptNumber: { startsWith: prefix },
    },
    orderBy: { receiptNumber: "desc" },
    select: { receiptNumber: true },
  });

  const nextSeq = latest ? parseReceiptSequence(latest.receiptNumber) + 1 : 1;
  return formatReceiptNumber(year, nextSeq);
}
