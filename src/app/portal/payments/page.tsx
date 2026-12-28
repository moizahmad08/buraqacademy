import Link from "next/link";
import { ArrowLeft, ReceiptText } from "lucide-react";
import { requireActiveStudentPage } from "@/lib/rbac";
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

export default async function StudentPaymentsPage() {
  const session = await requireActiveStudentPage();

  const payments = session.user.studentId
    ? await prisma.payment.findMany({
        where: { studentId: session.user.studentId },
        orderBy: { createdAt: "desc" },
        include: {
          enrollment: { include: { course: true } },
          receipt: true,
        },
      })
    : [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Portal
            </Link>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ReceiptText className="h-5 w-5 text-[#1D4ED8]" />
              <CardTitle className="text-2xl">
                Payment History &amp; Official Receipts
              </CardTitle>
            </div>
            <CardDescription>
              Private payment records for {session.user.name} (
              {session.user.studentCode}). Only you can view your payment
              history.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No payment records found yet.
              </p>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-bold text-[#0B1F3A]">
                        {payment.enrollment.course.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {payment.receipt
                          ? `Official Receipt: ${payment.receipt.receiptNumber}`
                          : "Receipt pending approval"}
                        {payment.transactionRef
                          ? ` • Ref: ${payment.transactionRef}`
                          : ""}
                      </p>
                    </div>
                    <Badge
                      variant={
                        payment.status === "APPROVED" ||
                        payment.status === "WAIVED"
                          ? "success"
                          : payment.status === "REJECTED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {payment.status.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
