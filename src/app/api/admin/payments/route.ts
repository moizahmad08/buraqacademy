import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canViewPaymentReceipts } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = new Set<string>([
  PaymentStatus.PENDING_UPLOAD,
  PaymentStatus.PENDING_APPROVAL,
  PaymentStatus.APPROVED,
  PaymentStatus.REJECTED,
  PaymentStatus.WAIVED,
]);

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canViewPaymentReceipts(session.user)) {
      return NextResponse.json(
        { error: "Access refused. Authorized admin or finance role required." },
        { status: 403 }
      );
    }

    const statusParam =
      request.nextUrl.searchParams.get("status") || PaymentStatus.PENDING_APPROVAL;

    const whereClause =
      statusParam === "ALL"
        ? {}
        : VALID_STATUSES.has(statusParam)
          ? { status: statusParam as PaymentStatus }
          : { status: PaymentStatus.PENDING_APPROVAL };

    const payments = await prisma.payment.findMany({
      where: whereClause,
      orderBy:
        statusParam === PaymentStatus.PENDING_APPROVAL
          ? { createdAt: "asc" }
          : { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        amountPkr: true,
        transactionRef: true,
        status: true,
        decisionReason: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
        student: {
          select: {
            id: true,
            studentCode: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phoneE164: true,
                accountStatus: true,
              },
            },
          },
        },
        enrollment: {
          select: {
            id: true,
            status: true,
            course: {
              select: {
                id: true,
                title: true,
                feePkr: true,
                isDemoPlaceholder: true,
              },
            },
          },
        },
        paymentUploads: {
          orderBy: { uploadedAt: "desc" },
          select: {
            id: true,
            originalFilename: true,
            mimeType: true,
            fileSizeBytes: true,
            uploadedAt: true,
          },
        },
        receipt: {
          select: {
            receiptNumber: true,
            issuedAt: true,
          },
        },
      },
    });

    return NextResponse.json({ payments });
  } catch (error) {
    console.error("[API /admin/payments] Error:", error);
    return NextResponse.json(
      { error: "Failed to load payment approval queue." },
      { status: 500 }
    );
  }
}
