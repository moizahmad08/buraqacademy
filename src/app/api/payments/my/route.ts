import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (session.user.role !== "STUDENT" || !session.user.studentId) {
      return NextResponse.json({ error: "Student account required." }, { status: 403 });
    }

    const payments = await prisma.payment.findMany({
      where: { studentId: session.user.studentId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        amountPkr: true,
        transactionRef: true,
        status: true,
        decisionReason: true,
        reviewedAt: true,
        createdAt: true,
        enrollment: {
          select: {
            status: true,
            course: {
              select: {
                title: true,
                slug: true,
                isDemoPlaceholder: true,
              },
            },
          },
        },
        receipt: {
          select: {
            receiptNumber: true,
            amountPkr: true,
            issuedAt: true,
          },
        },
        paymentUploads: {
          orderBy: { uploadedAt: "desc" },
          take: 1,
          select: {
            originalFilename: true,
            mimeType: true,
            uploadedAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      accountStatus: session.user.accountStatus,
      payments,
    });
  } catch (error) {
    console.error("[API /payments/my] Error:", error);
    return NextResponse.json(
      { error: "Failed to load payment history." },
      { status: 500 }
    );
  }
}
