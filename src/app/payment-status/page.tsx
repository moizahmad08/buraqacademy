import { redirect } from "next/navigation";
import {
  AlertTriangle,
  Clock,
  MessageCircle,
  ShieldAlert,
} from "lucide-react";
import { requireAuthenticatedPage } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogoutButton } from "@/components/auth/logout-button";
import { ReceiptUploadForm } from "@/components/payments/receipt-upload-form";
import { DEMO_PAYMENT_INSTRUCTIONS } from "@/lib/demo-content";

export default async function PaymentStatusPage() {
  const session = await requireAuthenticatedPage();

  if (session.user.role === "ADMIN") {
    redirect("/admin/payments");
  }
  if (session.user.accountStatus === "ACTIVE") {
    redirect("/portal");
  }

  const latestPayment = session.user.studentId
    ? await prisma.payment.findFirst({
        where: { studentId: session.user.studentId },
        orderBy: { updatedAt: "desc" },
        include: {
          enrollment: {
            include: { course: true },
          },
          paymentUploads: {
            orderBy: { uploadedAt: "desc" },
            take: 1,
          },
        },
      })
    : null;

  const status = session.user.accountStatus;
  const statusLabel = status.replace("_", " ");
  const isRejected = status === "REJECTED";
  const isPendingApproval = status === "PENDING_APPROVAL";
  const isSuspended = status === "SUSPENDED";

  const badgeVariant = isRejected || isSuspended ? "danger" : "warning";

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="mb-2 flex items-center justify-between gap-2">
              <Badge variant={badgeVariant}>{statusLabel}</Badge>
              <span className="font-mono text-xs text-[#475569]">
                ID: {session.user.studentCode ?? "Pending"}
              </span>
            </div>
            <CardTitle className="text-2xl">
              {isPendingApproval
                ? "Payment Under Admin Review"
                : isRejected
                  ? "Receipt Rejected — Upload Corrected Receipt"
                  : isSuspended
                    ? "Account Suspended"
                    : "Complete Payment to Unlock Your Portal"}
            </CardTitle>
            <CardDescription>
              {session.user.name} ({session.user.phoneE164}) • Portal access
              opens automatically once an admin approves your payment receipt.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {isRejected && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-bold">Rejection Reason from Admin:</p>
                  <p className="mt-1">
                    {latestPayment?.decisionReason ||
                      "Please upload a clearer photo or valid PDF of your payment receipt."}
                  </p>
                </div>
              </div>
            )}

            {isPendingApproval && (
              <div className="flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#DBEAFE]/50 p-4 text-sm text-[#1E3A8A]">
                <Clock className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-bold">Receipt Received — Pending Approval</p>
                  <p className="mt-1">
                    Your receipt{" "}
                    {latestPayment?.paymentUploads[0]?.originalFilename ? (
                      <strong>
                        ({latestPayment.paymentUploads[0].originalFilename})
                      </strong>
                    ) : null}{" "}
                    is in the admin approval queue. You will receive an email
                    and in-app notice with your official receipt number as soon
                    as it is approved.
                  </p>
                </div>
              </div>
            )}

            {isSuspended ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-bold">This account is suspended.</p>
                  <p className="mt-1">
                    Please contact Buraq Academy administration for assistance.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Charges & Official Payment Details */}
                <div className="rounded-xl border border-[#FDE68A] bg-[#FEFCE8] p-4 text-sm text-[#854D0E]">
                  <p className="font-bold">Official Payment Details</p>
                  <dl className="mt-3 space-y-1.5">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#92400E]">Selected Course:</dt>
                      <dd className="text-right font-semibold">
                        {latestPayment?.enrollment.course.title ??
                          "Buraq Academy Complete ETEA All-in-One Course"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#92400E]">Course Fee:</dt>
                      <dd className="font-semibold">
                        {latestPayment &&
                        !latestPayment.enrollment.course.isDemoPlaceholder
                          ? `PKR ${latestPayment.amountPkr.toLocaleString()}`
                          : DEMO_PAYMENT_INSTRUCTIONS.feeLabel}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#92400E]">Bank / Wallet:</dt>
                      <dd className="font-semibold">
                        {DEMO_PAYMENT_INSTRUCTIONS.bankOrWalletName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#92400E]">Account Title:</dt>
                      <dd className="font-semibold">
                        {DEMO_PAYMENT_INSTRUCTIONS.accountTitle}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#92400E]">Account Number:</dt>
                      <dd className="font-mono font-semibold">
                        {DEMO_PAYMENT_INSTRUCTIONS.accountNumber}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Upload Form */}
                <ReceiptUploadForm
                  courseSlug={latestPayment?.enrollment.course.slug}
                  isResubmission={isRejected || isPendingApproval}
                />
              </>
            )}

            <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
              <span>Need help with payment verification?</span>
              <a
                href={DEMO_PAYMENT_INSTRUCTIONS.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Support
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
