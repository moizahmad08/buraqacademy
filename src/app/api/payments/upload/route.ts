import { NextRequest, NextResponse } from "next/server";
import {
  AccountStatus,
  EnrollmentStatus,
  PaymentStatus,
} from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { validateReceiptFile } from "@/lib/file-validation";
import { receiptUploadMetadataSchema } from "@/lib/payment-validation";
import {
  buildReceiptObjectKey,
  putPrivateReceiptObject,
} from "@/lib/r2-storage";
import { writeAuditLog } from "@/lib/audit";
import { notifyAdminsOfReceiptUpload } from "@/lib/notifications";

function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return request.headers.get("x-real-ip") || null;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (session.user.role !== "STUDENT" || !session.user.studentId) {
      return NextResponse.json(
        { error: "Only student accounts can upload payment receipts." },
        { status: 403 }
      );
    }
    if (session.user.accountStatus === AccountStatus.SUSPENDED) {
      return NextResponse.json(
        { error: "Suspended accounts cannot upload receipts." },
        { status: 403 }
      );
    }

    const rate = checkRateLimit(
      `receipt-upload:${session.user.id}`,
      10,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many receipt uploads. Please wait a few minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { error: "Invalid multipart form submission." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Please select a receipt photo (JPG/PNG/WebP) or PDF file." },
        { status: 400 }
      );
    }

    const metaParsed = receiptUploadMetadataSchema.safeParse({
      courseSlug:
        typeof formData.get("courseSlug") === "string"
          ? String(formData.get("courseSlug"))
          : undefined,
      transactionRef:
        typeof formData.get("transactionRef") === "string"
          ? String(formData.get("transactionRef"))
          : undefined,
    });

    if (!metaParsed.success) {
      return NextResponse.json(
        {
          error: "Invalid receipt details.",
          fieldErrors: metaParsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const fileBytes = new Uint8Array(await fileEntry.arrayBuffer());
    const validatedFile = validateReceiptFile(fileBytes, fileEntry.name);
    if (!validatedFile.ok) {
      return NextResponse.json({ error: validatedFile.error }, { status: 400 });
    }

    const studentId = session.user.studentId;
    const { courseSlug, transactionRef } = metaParsed.data;

    // Resolve target course: explicit courseSlug -> student's existing enrollment -> first published course
    let enrollment = await prisma.enrollment.findFirst({
      where: {
        studentId,
        ...(courseSlug ? { course: { slug: courseSlug } } : {}),
      },
      include: { course: true },
      orderBy: { createdAt: "desc" },
    });

    if (!enrollment) {
      const course = courseSlug
        ? await prisma.course.findUnique({ where: { slug: courseSlug } })
        : await prisma.course.findFirst({
            where: { isPublished: true },
            orderBy: { sortOrder: "asc" },
          });

      if (!course) {
        return NextResponse.json(
          { error: "No course found to attach this payment receipt." },
          { status: 404 }
        );
      }

      enrollment = await prisma.enrollment.create({
        data: {
          studentId,
          courseId: course.id,
          status: EnrollmentStatus.PENDING_PAYMENT,
        },
        include: { course: true },
      });
    }

    // Find reusable pending/rejected payment or create a new payment record
    let payment = await prisma.payment.findFirst({
      where: {
        enrollmentId: enrollment.id,
        studentId,
        status: {
          in: [
            PaymentStatus.PENDING_UPLOAD,
            PaymentStatus.REJECTED,
            PaymentStatus.PENDING_APPROVAL,
          ],
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          enrollmentId: enrollment.id,
          studentId,
          amountPkr: enrollment.course.feePkr,
          transactionRef: transactionRef ?? null,
          status: PaymentStatus.PENDING_UPLOAD,
        },
      });
    }

    const objectKey = buildReceiptObjectKey(
      studentId,
      payment.id,
      validatedFile.extension
    );

    await putPrivateReceiptObject({
      objectKey,
      body: fileBytes,
      contentType: validatedFile.mimeType,
    });

    const updatedPayment = await prisma.$transaction(async (tx) => {
      await tx.paymentReceipt.create({
        data: {
          paymentId: payment.id,
          r2ObjectKey: objectKey,
          originalFilename: validatedFile.sanitizedFilename,
          mimeType: validatedFile.mimeType,
          fileSizeBytes: validatedFile.sizeBytes,
        },
      });

      const nextPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          transactionRef: transactionRef ?? payment.transactionRef,
          status: PaymentStatus.PENDING_APPROVAL,
          decisionReason: null,
        },
      });

      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: { status: EnrollmentStatus.PENDING_APPROVAL },
      });

      if (session.user.accountStatus !== AccountStatus.ACTIVE) {
        await tx.user.update({
          where: { id: session.user.id },
          data: { accountStatus: AccountStatus.PENDING_APPROVAL },
        });
      }

      return nextPayment;
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "RECEIPT_UPLOADED",
      entityType: "payment",
      entityId: updatedPayment.id,
      metadata: {
        courseId: enrollment.courseId,
        courseTitle: enrollment.course.title,
        mimeType: validatedFile.mimeType,
        sizeBytes: validatedFile.sizeBytes,
        transactionRef: transactionRef ?? null,
      },
      ipAddress: extractClientIp(request),
    });

    notifyAdminsOfReceiptUpload({
      studentName: session.user.name,
      studentPhone: session.user.phoneE164,
      courseTitle: enrollment.course.title,
      transactionRef,
    }).catch((err) => {
      console.error("[Payments] Admin notification failed:", err);
    });

    return NextResponse.json(
      {
        message: "Receipt uploaded. Your account is now Pending Approval.",
        paymentId: updatedPayment.id,
        status: PaymentStatus.PENDING_APPROVAL,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /payments/upload] Error:", error);
    return NextResponse.json(
      { error: "Unable to upload receipt right now. Please try again." },
      { status: 500 }
    );
  }
}
