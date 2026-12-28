import Link from "next/link";
import { EnrollmentStatus, ExamStatus } from "@prisma/client";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Flame,
  Megaphone,
  PlayCircle,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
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
import { buttonVariants } from "@/components/ui/button";
import { LogoutButton } from "@/components/auth/logout-button";
import { cn } from "@/lib/utils";
import type { SubjectBreakdownItem } from "@/lib/cbt-engine";

export default async function StudentPortalPage() {
  const session = await requireActiveStudentPage();
  const studentId = session.user.studentId!;

  const [student, enrollments, publishedResults] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: { currentStreakDays: true, studentCode: true },
    }),
    prisma.enrollment.findMany({
      where: {
        studentId,
        status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
      },
      include: { course: { select: { id: true, title: true } } },
    }),
    prisma.examResult.findMany({
      where: {
        studentId,
        publishedAt: { not: null },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        exam: { select: { title: true } },
      },
    }),
  ]);

  const eligibleCourseIds = enrollments.map((e) => e.courseId);

  const [exams, announcements] = await Promise.all([
    prisma.exam.findMany({
      where: {
        status: ExamStatus.PUBLISHED,
        OR: [{ courseId: null }, { courseId: { in: eligibleCourseIds } }],
      },
      orderBy: [{ opensAt: "asc" }, { createdAt: "desc" }],
      take: 12,
      include: {
        _count: { select: { examQuestions: true } },
        attempts: {
          where: { studentId },
          orderBy: { attemptNumber: "desc" },
          take: 1,
          select: { id: true, status: true },
        },
      },
    }),
    prisma.announcement.findMany({
      where: {
        OR: [{ courseId: null }, { courseId: { in: eligibleCourseIds } }],
      },
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      take: 5,
    }),
  ]);

  const avgPct =
    publishedResults.length > 0
      ? Math.round(
          (publishedResults.reduce((sum, r) => sum + Number(r.percentage), 0) /
            publishedResults.length) *
            10
        ) / 10
      : null;

  // Aggregate subject-wise weak areas across published results
  const weakSubjects = new Set<string>();
  for (const r of publishedResults) {
    const items =
      (r.subjectBreakdownJson as unknown as SubjectBreakdownItem[]) || [];
    for (const item of items) {
      if (item.isWeak) weakSubjects.add(item.subjectName);
    }
  }

  const nextExam = exams[0] ?? null;
  const chartData = [...publishedResults].reverse();

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <BrandLogo />
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/portal/resources"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Notes &amp; Videos
            </Link>
            <Link
              href="/portal/merit"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <Calculator className="h-3.5 w-3.5" />
              Merit Calculator
            </Link>
            <Link
              href="/portal/payments"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <ReceiptText className="h-3.5 w-3.5" />
              Payments
            </Link>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        {/* Next-Test Reminder Banner */}
        {nextExam && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#0B1F3A] p-5 text-white sm:flex-row sm:items-center">
            <div>
              <Badge variant="gold" className="mb-1.5">
                Next Scheduled Test
              </Badge>
              <p className="text-lg font-bold">{nextExam.title}</p>
              <p className="text-xs text-[#CBD5E1]">
                {nextExam._count.examQuestions} Questions •{" "}
                {Math.round(nextExam.durationSeconds / 60)} Minutes
              </p>
            </div>
            <Link
              href={`/portal/exams/${nextExam.id}`}
              className={cn(buttonVariants({ variant: "gold", size: "default" }))}
            >
              <PlayCircle className="h-4 w-4" />
              {nextExam.attempts[0]?.status === "IN_PROGRESS"
                ? "Resume CBT"
                : "Start CBT Exam"}
            </Link>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Enrolled Course</CardDescription>
              <CardTitle className="text-base">
                {enrollments[0]?.course.title ?? "Active Student Portal"}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#475569]">
              ID: <span className="font-mono">{student?.studentCode}</span> •{" "}
              <Badge variant="success">ACTIVE</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Daily Practice Streak</CardDescription>
                <Flame className="h-4 w-4 text-[#D97706]" />
              </div>
              <CardTitle className="text-2xl tabular-nums">
                {student?.currentStreakDays ?? 0} Days
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#475569]">
              Take a daily quiz to build consistency before exam day.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Average Published Score</CardDescription>
                <TrendingUp className="h-4 w-4 text-[#1D4ED8]" />
              </div>
              <CardTitle className="text-2xl tabular-nums">
                {avgPct !== null ? `${avgPct}%` : "—"}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#475569]">
              Based on {publishedResults.length} published exam(s).
            </CardContent>
          </Card>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Available Tests */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-lg">
                Available Tests &amp; CBTs
              </CardTitle>
              <CardDescription>
                Daily quizzes, weekly tests, mock exams, and full-length CBTs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {exams.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  No published tests are scheduled yet. Check back soon!
                </p>
              ) : (
                exams.map((exam) => {
                  const latestAttempt = exam.attempts[0];
                  const isInProgress = latestAttempt?.status === "IN_PROGRESS";
                  return (
                    <div
                      key={exam.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="blue">
                            {exam.examType.replace("_", " ")}
                          </Badge>
                          <span className="text-xs text-[#475569]">
                            {exam._count.examQuestions} Qs •{" "}
                            {Math.round(exam.durationSeconds / 60)} min
                          </span>
                        </div>
                        <p className="mt-1 font-bold text-[#0B1F3A]">
                          {exam.title}
                        </p>
                      </div>
                      <Link
                        href={`/portal/exams/${exam.id}`}
                        className={cn(
                          buttonVariants({ variant: "primary", size: "sm" })
                        )}
                      >
                        {isInProgress ? "Resume" : "Start Test"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right: Progress Chart, Weak Areas & Notices */}
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Score Progress Over Time
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {chartData.length === 0 ? (
                  <p className="text-sm text-[#475569]">
                    Complete your first published test to see your score trend
                    and weak-subject feedback.
                  </p>
                ) : (
                  <>
                    <div className="flex h-36 items-end gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      {chartData.map((r) => {
                        const pct = Math.max(
                          6,
                          Math.min(100, Number(r.percentage))
                        );
                        return (
                          <Link
                            key={r.id}
                            href={`/portal/results/${r.attemptId}`}
                            title={`${r.exam.title}: ${Number(r.percentage).toFixed(1)}%`}
                            className="group flex flex-1 flex-col items-center gap-1"
                          >
                            <span className="text-[10px] font-bold text-[#0B1F3A] tabular-nums">
                              {Math.round(Number(r.percentage))}%
                            </span>
                            <div
                              className="w-full rounded-t-md bg-[#1D4ED8] transition-colors group-hover:bg-[#0B1F3A]"
                              style={{ height: `${pct}%` }}
                            />
                          </Link>
                        );
                      })}
                    </div>

                    {weakSubjects.size > 0 && (
                      <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                        <p className="font-bold">Subjects Needing Focus:</p>
                        <p className="mt-1">
                          {Array.from(weakSubjects).join(", ")}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[#1D4ED8]" />
                  <CardTitle className="text-lg">Notices</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {announcements.length === 0 ? (
                  <p className="text-sm text-[#475569]">No notices right now.</p>
                ) : (
                  <ul className="divide-y divide-[#E2E8F0]">
                    {announcements.map((a) => (
                      <li key={a.id} className="py-2.5 text-sm">
                        <p className="font-semibold text-[#0B1F3A]">
                          {a.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#475569]">{a.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
