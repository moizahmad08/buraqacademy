import { NextResponse } from "next/server";
import { EnrollmentStatus, ExamStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json(
        { error: "Active approved student account required." },
        { status: 403 }
      );
    }

    const studentId = session.user.studentId;
    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId,
        status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
      },
      select: { courseId: true },
    });
    const eligibleCourseIds = enrollments.map((e) => e.courseId);

    const exams = await prisma.exam.findMany({
      where: {
        status: ExamStatus.PUBLISHED,
        OR: [{ courseId: null }, { courseId: { in: eligibleCourseIds } }],
      },
      orderBy: [{ opensAt: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        examType: true,
        durationSeconds: true,
        opensAt: true,
        closesAt: true,
        maxAttempts: true,
        defaultMarksPerQuestion: true,
        negativeMarksPerWrong: true,
        resultsPublishedAt: true,
        reviewReleased: true,
        course: { select: { title: true } },
        _count: { select: { examQuestions: true } },
        attempts: {
          where: { studentId },
          orderBy: { attemptNumber: "desc" },
          select: {
            id: true,
            attemptNumber: true,
            status: true,
            deadlineAt: true,
            submittedAt: true,
            result: {
              select: {
                finalScore: true,
                maxScore: true,
                percentage: true,
                publishedAt: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ exams });
  } catch (error) {
    console.error("[API /student/exams GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load eligible exams." },
      { status: 500 }
    );
  }
}
