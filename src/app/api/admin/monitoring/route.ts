import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const now = new Date();
    const [liveAttempts, recentEvents, suspiciousUsers] = await Promise.all([
      prisma.examAttempt.findMany({
        where: {
          status: AttemptStatus.IN_PROGRESS,
          deadlineAt: { gt: now },
        },
        orderBy: { lastHeartbeatAt: "desc" },
        take: 100,
        include: {
          exam: { select: { id: true, title: true } },
          student: {
            select: {
              studentCode: true,
              user: { select: { name: true, phoneE164: true } },
            },
          },
          _count: {
            select: { answers: true, events: true },
          },
        },
      }),
      prisma.examEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          attempt: {
            select: {
              exam: { select: { title: true } },
              student: {
                select: {
                  studentCode: true,
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.user.count({ where: { isSuspicious: true } }),
    ]);

    return NextResponse.json({
      systemHealth: {
        status: "HEALTHY",
        serverTime: now.toISOString(),
        liveAttemptsCount: liveAttempts.length,
        suspiciousUsersCount: suspiciousUsers,
      },
      liveAttempts: liveAttempts.map((a) => ({
        id: a.id,
        examTitle: a.exam.title,
        studentName: a.student.user.name,
        studentCode: a.student.studentCode,
        studentPhone: a.student.user.phoneE164,
        answeredCount: a._count.answers,
        eventsCount: a._count.events,
        lastHeartbeatAt: a.lastHeartbeatAt,
        deadlineAt: a.deadlineAt,
      })),
      recentEvents: recentEvents.map((ev) => ({
        id: ev.id,
        eventType: ev.eventType,
        studentName: ev.attempt.student.user.name,
        studentCode: ev.attempt.student.studentCode,
        examTitle: ev.attempt.exam.title,
        createdAt: ev.createdAt,
      })),
    });
  } catch (error) {
    console.error("[API /admin/monitoring GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load live monitoring data." },
      { status: 500 }
    );
  }
}
