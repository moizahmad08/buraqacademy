import { NextRequest, NextResponse } from "next/server";
import {
  AccountStatus,
  EnrollmentStatus,
  PaymentStatus,
} from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canViewPaymentReceipts } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { adminPaymentDecisionSchema } from "@/lib/payment-validation";
import { generateNextReceiptNumber } from "@/lib/receipts";
import { writeAuditLog } from "@/lib/audit";
import {
  notifyStudentOfPaymentApproved,
  notifyStudentOfPaymentRejected,
} from "@/lib/notifications";

function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return request.headers.get("x-real-ip") || null;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> }
) {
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

    const { paymentId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = adminPaymentDecisionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please provide a valid decision and reason.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { decision, reason } = parsed.data;

    const existingPayment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        receipt: true,
        enrollment: {
          include: { course: true },
        },
        student: {
          include: {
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
      },
    });

    if (!existingPayment) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    if (
      existingPayment.status === PaymentStatus.APPROVED ||
      existingPayment.status === PaymentStatus.WAIVED
    ) {
      return NextResponse.json(
        { error: "This payment has already been approved or waived." },
        { status: 409 }
      );
    }

    const now = new Date();
    const studentUser = existingPayment.student.user;
    const courseTitle = existingPayment.enrollment.course.title;
    const previousStatus = existingPayment.status;

    if (decision === "APPROVE" || decision === "WAIVE") {
      const isWaiver = decision === "WAIVE";

      const result = await prisma.$transaction(async (tx) => {
        const receiptNumber =
          existingPayment.receipt?.receiptNumber ??
          (await generateNextReceiptNumber(tx, now));

        if (!existingPayment.receipt) {
          await tx.receipt.create({
            data: {
              paymentId: existingPayment.id,
              receiptNumber,
              studentNameSnapshot: studentUser.name,
              courseTitleSnapshot: courseTitle,
              amountPkr: isWaiver ? 0 : existingPayment.amountPkr,
              issuedByUserId: session.user.id,
              issuedAt: now,
            },
          });
        }

        const updatedPayment = await tx.payment.update({
          where: { id: existingPayment.id },
          data: {
            status: isWaiver ? PaymentStatus.WAIVED : PaymentStatus.APPROVED,
            reviewedByUserId: session.user.id,
            reviewedAt: now,
            decisionReason: reason ?? null,
          },
        });

        await tx.enrollment.update({
          where: { id: existingPayment.enrollmentId },
          data: {
            status: isWaiver
              ? EnrollmentStatus.WAIVED
              : EnrollmentStatus.ACTIVE,
            activatedAt: now,
            waiverReason: isWaiver ? reason ?? null : null,
          },
        });

        await tx.user.update({
          where: { id: studentUser.id },
          data: { accountStatus: AccountStatus.ACTIVE },
        });

        return { updatedPayment, receiptNumber };
      });

      await writeAuditLog({
        actorUserId: session.user.id,
        action: isWaiver ? "PAYMENT_WAIVED" : "PAYMENT_APPROVED",
        entityType: "payment",
        entityId: existingPayment.id,
        reason: reason ?? (isWaiver ? "Admin waiver" : "Receipt verified"),
        metadata: {
          previousStatus,
          newStatus: result.updatedPayment.status,
          receiptNumber: result.receiptNumber,
          studentUserId: studentUser.id,
          courseTitle,
        },
        ipAddress: extractClientIp(request),
      });

      notifyStudentOfPaymentApproved({
        userId: studentUser.id,
        studentName: studentUser.name,
        studentEmail: studentUser.email,
        studentPhone: studentUser.phoneE164,
        courseTitle,
        receiptNumber: result.receiptNumber,
        isWaiver,
      }).catch((err) => {
        console.error("[Payments] Student approval notification error:", err);
      });

      return NextResponse.json({
        message: isWaiver
          ? `Admin waiver granted. Receipt ${result.receiptNumber} issued.`
          : `Payment approved. Receipt ${result.receiptNumber} issued and portal unlocked.`,
        status: result.updatedPayment.status,
        receiptNumber: result.receiptNumber,
      });
    }

    // REJECT path
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: PaymentStatus.REJECTED,
          reviewedByUserId: session.user.id,
          reviewedAt: now,
          decisionReason: reason!,
        },
      });

      await tx.enrollment.update({
        where: { id: existingPayment.enrollmentId },
        data: { status: EnrollmentStatus.REJECTED },
      });

      const otherActiveEnrollments = await tx.enrollment.count({
        where: {
          studentId: existingPayment.studentId,
          id: { not: existingPayment.enrollmentId },
          status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
        },
      });

      if (otherActiveEnrollments === 0) {
        await tx.user.update({
          where: { id: studentUser.id },
          data: { accountStatus: AccountStatus.REJECTED },
        });
      }
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "PAYMENT_REJECTED",
      entityType: "payment",
      entityId: existingPayment.id,
      reason: reason!,
      metadata: {
        previousStatus,
        newStatus: PaymentStatus.REJECTED,
        studentUserId: studentUser.id,
        courseTitle,
      },
      ipAddress: extractClientIp(request),
    });

    notifyStudentOfPaymentRejected({
      userId: studentUser.id,
      studentName: studentUser.name,
      studentEmail: studentUser.email,
      studentPhone: studentUser.phoneE164,
      courseTitle,
      reason: reason!,
    }).catch((err) => {
      console.error("[Payments] Student rejection notification error:", err);
    });

    return NextResponse.json({
      message: "Payment rejected. Student has been notified with the reason.",
      status: PaymentStatus.REJECTED,
    });
  } catch (error) {
    console.error("[API /admin/payments/decision] Error:", error);
    return NextResponse.json(
      { error: "Failed to record payment decision." },
      { status: 500 }
    );
  }
}
