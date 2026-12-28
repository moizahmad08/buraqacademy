import Link from "next/link";
import {
  AccountStatus,
  PaymentStatus,
  ReviewStatus,
  UserRole,
} from "@prisma/client";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CreditCard,
  Users,
} from "lucide-react";
import { requireAdminPage } from "@/lib/rbac";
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
import { buttonVariants } from "@/components/ui/button";
import { LogoutButton } from "@/components/auth/logout-button";
import { cn } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const session = await requireAdminPage();

  const [
    pendingApprovals,
    activeStudents,
    suspiciousCount,
    approvedQuestions,
    recentNotices,
  ] = await Promise.all([
    prisma.payment.count({
      where: { status: PaymentStatus.PENDING_APPROVAL },
    }),
    prisma.user.count({
      where: { role: UserRole.STUDENT, accountStatus: AccountStatus.ACTIVE },
    }),
    prisma.user.count({
      where: { role: UserRole.STUDENT, isSuspicious: true },
    }),
    prisma.question.count({
      where: { reviewStatus: ReviewStatus.APPROVED },
    }),
    prisma.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <Badge variant="navy">ADMIN PANEL</Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A]">
              Buraq Academy Administration
            </h1>
            <p className="text-sm text-[#475569]">
              Signed in as {session.user.name} ({session.user.email})
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/exams"
              className={cn(buttonVariants({ variant: "gold", size: "sm" }))}
            >
              Exam Builder &amp; Results
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/admin/resources"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Upload Notes &amp; Lectures
            </Link>
            <Link
              href="/admin/monitoring"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Live Monitor &amp; Audit Log
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Pending Approvals</CardDescription>
                <CreditCard className="h-4 w-4 text-[#D4A017]" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {pendingApprovals}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/admin/payments"
                className={cn(
                  buttonVariants({ variant: "primary", size: "sm" }),
                  "w-full"
                )}
              >
                Payment Queue
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Suspicious Accounts</CardDescription>
                <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {suspiciousCount}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/admin/students"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "w-full"
                )}
              >
                Students &amp; Security
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Approved Questions</CardDescription>
                <BookOpenCheck className="h-4 w-4 text-[#059669]" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {approvedQuestions}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/admin/questions"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "w-full"
                )}
              >
                Question Bank
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Active Students</CardDescription>
                <Users className="h-4 w-4 text-[#1D4ED8]" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {activeStudents}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#475569]">
              Approved &amp; unlocked for student portal access.
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Admin Notices</CardTitle>
            <CardDescription>
              Automatic alerts whenever a student signs up or uploads a receipt.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentNotices.length === 0 ? (
              <p className="text-sm text-[#475569]">No recent notices yet.</p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {recentNotices.map((n) => (
                  <li key={n.id} className="py-3 text-sm">
                    <p className="font-semibold text-[#0B1F3A]">{n.title}</p>
                    <p className="mt-0.5 text-xs text-[#475569]">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
