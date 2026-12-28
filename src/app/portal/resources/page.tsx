import Link from "next/link";
import { EnrollmentStatus } from "@prisma/client";
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Radio,
  Video,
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
import { LogoutButton } from "@/components/auth/logout-button";

export default async function StudentResourcesPage() {
  const session = await requireActiveStudentPage();
  const studentId = session.user.studentId!;

  const enrollments = await prisma.enrollment.findMany({
    where: {
      studentId,
      status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
    },
    select: { courseId: true },
  });
  const eligibleCourseIds = enrollments.map((e) => e.courseId);

  const resources = await prisma.resource.findMany({
    where: {
      isPublished: true,
      OR: [
        { isPublicFree: true },
        { courseId: { in: eligibleCourseIds } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { title: true } },
    },
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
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

        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">
            Notes, Recorded Lectures &amp; Live Classes
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Study materials unlocked exclusively for your approved courses.
          </p>
        </div>

        {resources.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-sm text-[#475569]">
              No study notes or recordings have been published for your enrolled
              course yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {resources.map((res) => (
              <Card key={res.id}>
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        res.resourceType === "LIVE_CLASS_LINK"
                          ? "danger"
                          : res.resourceType === "RECORDED_LECTURE"
                            ? "blue"
                            : "gold"
                      }
                    >
                      {res.resourceType.replace(/_/g, " ")}
                    </Badge>
                    {res.course && (
                      <span className="text-xs text-[#475569]">
                        {res.course.title}
                      </span>
                    )}
                  </div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    {res.resourceType === "LIVE_CLASS_LINK" ? (
                      <Radio className="h-4 w-4 text-[#DC2626]" />
                    ) : res.resourceType === "RECORDED_LECTURE" ? (
                      <Video className="h-4 w-4 text-[#1D4ED8]" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-[#A16207]" />
                    )}
                    {res.title}
                  </CardTitle>
                  {res.description && (
                    <CardDescription>{res.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="flex flex-wrap gap-4">
                  {res.r2ObjectKey && (
                    <a
                      href={`/api/student/resources/${res.id}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] hover:underline"
                    >
                      <BookOpen className="h-4 w-4 text-[#1D4ED8]" />
                      Download / View PDF Notes
                    </a>
                  )}
                  {res.externalUrl && (
                    <a
                      href={res.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Open Resource
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
