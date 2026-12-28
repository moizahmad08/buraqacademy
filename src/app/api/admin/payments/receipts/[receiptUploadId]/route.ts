import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canViewPaymentReceipts } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { getPrivateReceiptBytes } from "@/lib/r2-storage";

/**
 * Serves a private uploaded receipt strictly to authorized Admin / Finance roles.
 * Never exposes public R2 bucket URLs or local storage paths.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ receiptUploadId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canViewPaymentReceipts(session.user)) {
      return NextResponse.json(
        { error: "Access refused. Receipts are visible only to authorized staff." },
        { status: 403 }
      );
    }

    const { receiptUploadId } = await context.params;
    const upload = await prisma.paymentReceipt.findUnique({
      where: { id: receiptUploadId },
      select: {
        r2ObjectKey: true,
        mimeType: true,
        originalFilename: true,
      },
    });

    if (!upload) {
      return NextResponse.json({ error: "Receipt file not found." }, { status: 404 });
    }

    const bytes = await getPrivateReceiptBytes(upload.r2ObjectKey);

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": upload.mimeType,
        "Content-Disposition": `inline; filename="${upload.originalFilename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[API /admin/payments/receipts] Error:", error);
    return NextResponse.json(
      { error: "Unable to load private receipt file." },
      { status: 500 }
    );
  }
}
