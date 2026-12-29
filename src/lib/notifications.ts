import { NotificationType, UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { formatWhatsAppNumber, sendWhatsAppMessage } from "./whatsapp";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "https://buraqacademy.org"
  ).replace(/\/+$/, "");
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
  whatsappText?: string;
}): Promise<void> {
  const admins = await prisma.user.findMany({
    where: {
      role: { in: [UserRole.ADMIN, UserRole.FINANCE] },
      accountStatus: "ACTIVE",
    },
    select: { id: true, email: true, phoneE164: true },
  });

  const adminWhatsAppTargets = new Set<string>();
  const configuredAdminPhone = formatWhatsAppNumber(
    process.env.EVOLUTION_ADMIN_PHONE
  );
  if (configuredAdminPhone) {
    adminWhatsAppTargets.add(configuredAdminPhone);
  }

  if (admins.length > 0) {
    await Promise.all(
      admins.map(async (admin) => {
        const normalized = formatWhatsAppNumber(admin.phoneE164);
        if (normalized) {
          adminWhatsAppTargets.add(normalized);
        }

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

  const waMessage =
    params.whatsappText ??
    `*Buraq Academy Admin Alert*\n*${params.title}*\n\n${params.body}\n\nOpen: ${getAppBaseUrl()}${params.actionUrl}`;

  if (adminWhatsAppTargets.size > 0) {
    await Promise.all(
      Array.from(adminWhatsAppTargets).map((phone) =>
        sendWhatsAppMessage({ to: phone, text: waMessage })
      )
    );
  }
}

/**
 * Notifies all active Admins (in-app + email + WhatsApp) and sends a WhatsApp
 * welcome message to the student whenever a new student signs up.
 */
export async function notifyAdminsOfNewSignup(params: {
  studentName: string;
  studentPhone: string;
  studentEmail: string;
}): Promise<void> {
  const baseUrl = getAppBaseUrl();

  await Promise.all([
    notifyActiveAdmins({
      type: NotificationType.NEW_SIGNUP,
      title: `New student registration: ${params.studentName}`,
      body: `${params.studentName} (${params.studentPhone}, ${params.studentEmail}) signed up and is in Pending Payment state.`,
      actionUrl: "/admin/payments",
    }),
    sendWhatsAppMessage({
      to: params.studentPhone,
      text: `Assalam-o-Alaikum *${params.studentName}*!\n\nWelcome to *Buraq Academy — ETEA CBT Portal*.\nYour account has been created in *Pending Payment* status.\n\nPlease upload your fee receipt here to unlock your tests & study notes:\n${baseUrl}/payment-status`,
    }),
  ]);
}

/**
 * Notifies all active Admins (in-app + email + WhatsApp) and confirms via
 * WhatsApp to the student whenever a payment receipt is uploaded.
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
  const baseUrl = getAppBaseUrl();

  await Promise.all([
    notifyActiveAdmins({
      type: NotificationType.RECEIPT_UPLOADED,
      title: `Payment receipt uploaded: ${params.studentName}`,
      body: `${params.studentName} (${params.studentPhone}) uploaded a payment receipt for ${params.courseTitle}${refNote}. Review in the Payment Approvals Queue.`,
      actionUrl: "/admin/payments",
    }),
    sendWhatsAppMessage({
      to: params.studentPhone,
      text: `Assalam-o-Alaikum *${params.studentName}*,\n\nWe received your payment receipt for *${params.courseTitle}*${refNote}.\nOur team is verifying it now. You will receive a WhatsApp confirmation as soon as your portal is unlocked.\n\nTrack status: ${baseUrl}/payment-status`,
    }),
  ]);
}

/**
 * Notifies a student (in-app + email + WhatsApp) when payment is approved or waived.
 */
export async function notifyStudentOfPaymentApproved(params: {
  userId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string | null;
  courseTitle: string;
  receiptNumber: string;
  isWaiver?: boolean;
}): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const title = params.isWaiver
    ? `Enrollment approved (Admin Waiver) — ${params.receiptNumber}`
    : `Payment approved — Receipt ${params.receiptNumber}`;
  const body = `Congratulations ${params.studentName}! Your enrollment in ${params.courseTitle} is now active. Official Receipt Number: ${params.receiptNumber}. Your student portal is now unlocked.`;

  const [sent] = await Promise.all([
    sendTransactionalEmail({
      to: params.studentEmail,
      subject: `[Buraq Academy] ${title}`,
      html: `<p>${body}</p><p>Log in now to access your tests, study notes, and portal.</p>`,
    }),
    params.studentPhone
      ? sendWhatsAppMessage({
          to: params.studentPhone,
          text: `*Congratulations ${params.studentName}!*\n\nYour enrollment in *${params.courseTitle}* at *Buraq Academy* is now *ACTIVE*.\nOfficial Receipt: *${params.receiptNumber}*\n\nLog in to start your ETEA CBT mock tests & study notes:\n${baseUrl}/portal`,
        })
      : Promise.resolve({ sent: false, skipped: true }),
  ]);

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
 * Notifies a student (in-app + email + WhatsApp) when payment is rejected,
 * including the exact reason.
 */
export async function notifyStudentOfPaymentRejected(params: {
  userId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string | null;
  courseTitle: string;
  reason: string;
}): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const title = `Payment receipt requires correction`;
  const body = `Hello ${params.studentName}, your payment receipt for ${params.courseTitle} was not approved. Reason: ${params.reason}. Please log in and upload a corrected receipt.`;

  const [sent] = await Promise.all([
    sendTransactionalEmail({
      to: params.studentEmail,
      subject: `[Buraq Academy] ${title}`,
      html: `<p>${body}</p>`,
    }),
    params.studentPhone
      ? sendWhatsAppMessage({
          to: params.studentPhone,
          text: `Assalam-o-Alaikum *${params.studentName}*,\n\nYour payment receipt for *${params.courseTitle}* requires correction.\n*Reason:* ${params.reason}\n\nPlease upload a corrected receipt here:\n${baseUrl}/payment-status`,
        })
      : Promise.resolve({ sent: false, skipped: true }),
  ]);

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

/**
 * Notifies a student (in-app + WhatsApp) when their CBT exam result is published.
 */
export async function notifyStudentOfExamResult(params: {
  userId: string;
  studentName: string;
  studentPhone?: string | null;
  examTitle: string;
  attemptId: string;
  finalScore: number;
  maxScore: number;
  percentage: number;
}): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const title = `Result published: ${params.examTitle}`;
  const body = `You scored ${params.finalScore}/${params.maxScore} (${params.percentage}%) in ${params.examTitle}.`;

  await Promise.all([
    prisma.notification.create({
      data: {
        userId: params.userId,
        type: NotificationType.RESULT_PUBLISHED,
        title,
        body,
        actionUrl: `/portal/results/${params.attemptId}`,
      },
    }),
    params.studentPhone
      ? sendWhatsAppMessage({
          to: params.studentPhone,
          text: `*Buraq Academy — Exam Result*\n\nAssalam-o-Alaikum *${params.studentName}*,\nYour result for *${params.examTitle}* is ready!\n\nScore: *${params.finalScore} / ${params.maxScore}* (*${params.percentage}%*)\n\nView detailed subject breakdown:\n${baseUrl}/portal/results/${params.attemptId}`,
        })
      : Promise.resolve({ sent: false, skipped: true }),
  ]);
}
