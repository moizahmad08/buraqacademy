import { NotificationType, UserRole } from "@prisma/client";
import { prisma } from "./prisma";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

/**
 * Sends transactional email via Resend when RESEND_API_KEY is configured.
 * In local development without an API key, logs a structured message safely.
 */
export async function sendTransactionalEmail(
  params: SendEmailParams
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM || "Buraq Academy <noreply@buraqacademy.example>";

  if (!apiKey) {
    console.info(
      `[Email:DEV-LOG] To=${params.to} | Subject="${params.subject}"`
    );
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });
    return res.ok;
  } catch (err) {
    console.error("[Email] Failed to send email:", err);
    return false;
  }
}

async function notifyActiveAdmins(params: {
  type: NotificationType;
  title: string;
  body: string;
  actionUrl: string;
}): Promise<void> {
  const admins = await prisma.user.findMany({
    where: {
      role: { in: [UserRole.ADMIN, UserRole.FINANCE] },
      accountStatus: "ACTIVE",
    },
    select: { id: true, email: true },
  });

  if (admins.length === 0) return;

  await Promise.all(
    admins.map(async (admin) => {
      const sent = await sendTransactionalEmail({
        to: admin.email,
        subject: `[Buraq Academy] ${params.title}`,
        html: `<p>${params.body}</p><p>Open the Admin Panel to review the approval queue.</p>`,
      });

      await prisma.notification.create({
        data: {
          userId: admin.id,
          type: params.type,
          title: params.title,
          body: params.body,
          actionUrl: params.actionUrl,
          emailSentAt: sent ? new Date() : null,
        },
      });
    })
  );
}

/**
 * Notifies all active Admins (in-app + email) whenever a new student signs up.
 */
export async function notifyAdminsOfNewSignup(params: {
  studentName: string;
  studentPhone: string;
  studentEmail: string;
}): Promise<void> {
  await notifyActiveAdmins({
    type: NotificationType.NEW_SIGNUP,
    title: `New student registration: ${params.studentName}`,
    body: `${params.studentName} (${params.studentPhone}, ${params.studentEmail}) signed up and is in Pending Payment state.`,
    actionUrl: "/admin/payments",
  });
}

/**
 * Notifies all active Admins (in-app + email) whenever a student uploads a payment receipt.
 */
export async function notifyAdminsOfReceiptUpload(params: {
  studentName: string;
  studentPhone: string;
  courseTitle: string;
  transactionRef?: string | null;
}): Promise<void> {
  const refNote = params.transactionRef
    ? ` (Ref: ${params.transactionRef})`
    : "";
  await notifyActiveAdmins({
    type: NotificationType.RECEIPT_UPLOADED,
    title: `Payment receipt uploaded: ${params.studentName}`,
    body: `${params.studentName} (${params.studentPhone}) uploaded a payment receipt for ${params.courseTitle}${refNote}. Review in the Payment Approvals Queue.`,
    actionUrl: "/admin/payments",
  });
}

/**
 * Notifies a student (in-app + email) when payment is approved or waived.
 */
export async function notifyStudentOfPaymentApproved(params: {
  userId: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  receiptNumber: string;
  isWaiver?: boolean;
}): Promise<void> {
  const title = params.isWaiver
    ? `Enrollment approved (Admin Waiver) — ${params.receiptNumber}`
    : `Payment approved — Receipt ${params.receiptNumber}`;
  const body = `Congratulations ${params.studentName}! Your enrollment in ${params.courseTitle} is now active. Official Receipt Number: ${params.receiptNumber}. Your student portal is now unlocked.`;

  const sent = await sendTransactionalEmail({
    to: params.studentEmail,
    subject: `[Buraq Academy] ${title}`,
    html: `<p>${body}</p><p>Log in now to access your tests, study notes, and portal.</p>`,
  });

  await prisma.notification.create({
    data: {
      userId: params.userId,
      type: NotificationType.PAYMENT_APPROVED,
      title,
      body,
      actionUrl: "/portal",
      emailSentAt: sent ? new Date() : null,
    },
  });
}

/**
 * Notifies a student (in-app + email) when payment is rejected, including the exact reason.
 */
export async function notifyStudentOfPaymentRejected(params: {
  userId: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  reason: string;
}): Promise<void> {
  const title = `Payment receipt requires correction`;
  const body = `Hello ${params.studentName}, your payment receipt for ${params.courseTitle} was not approved. Reason: ${params.reason}. Please log in and upload a corrected receipt.`;

  const sent = await sendTransactionalEmail({
    to: params.studentEmail,
    subject: `[Buraq Academy] ${title}`,
    html: `<p>${body}</p>`,
  });

  await prisma.notification.create({
    data: {
      userId: params.userId,
      type: NotificationType.PAYMENT_REJECTED,
      title,
      body,
      actionUrl: "/payment-status",
      emailSentAt: sent ? new Date() : null,
    },
  });
}
