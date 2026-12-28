import { NextRequest, NextResponse } from "next/server";
import { AccountStatus, AttemptStatus, UserRole } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json(
        { error: "Access refused. Admin role required." },
        { status: 403 }
      );
    }

    const filter = request.nextUrl.searchParams.get("filter") || "SUSPICIOUS";
    const query = (request.nextUrl.searchParams.get("q") || "").trim();
    const now = new Date();

    const whereClause: Record<string, unknown> = {
      role: UserRole.STUDENT,
    };

    if (filter === "SUSPICIOUS") {
      whereClause.isSuspicious = true;
    } else if (filter === "ACTIVE") {
      whereClause.accountStatus = AccountStatus.ACTIVE;
    } else if (filter === "SUSPENDED") {
      whereClause.accountStatus = AccountStatus.SUSPENDED;
    } else if (filter === "PENDING") {
      whereClause.accountStatus = {
        in: [AccountStatus.PENDING_PAYMENT, AccountStatus.PENDING_APPROVAL],
      };
    }

    if (query.length > 0) {
      whereClause.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
        { phoneE164: { contains: query, mode: "insensitive" } },
        { student: { studentCode: { contains: query, mode: "insensitive" } } },
      ];
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      orderBy: [{ isSuspicious: "desc" }, { updatedAt: "desc" }],
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        phoneE164: true,
        accountStatus: true,
        isSuspicious: true,
        suspiciousReason: true,
        createdAt: true,
        student: {
          select: {
            id: true,
            studentCode: true,
            examAttempts: {
              where: {
                status: AttemptStatus.IN_PROGRESS,
                deadlineAt: { gt: now },
              },
              take: 1,
              select: {
                id: true,
                lastHeartbeatAt: true,
                deadlineAt: true,
              },
            },
          },
        },
        sessions: {
          where: {
            revokedAt: null,
            expiresAt: { gt: now },
          },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            deviceType: true,
            ipAddress: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      students: users.map((u) => ({
        userId: u.id,
        name: u.name,
        email: u.email,
        phoneE164: u.phoneE164,
        accountStatus: u.accountStatus,
        isSuspicious: u.isSuspicious,
        suspiciousReason: u.suspiciousReason,
        studentCode: u.student?.studentCode ?? null,
        activeSession: u.sessions[0] ?? null,
        activeExamAttempt: u.student?.examAttempts[0] ?? null,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    console.error("[API /admin/students] Error:", error);
    return NextResponse.json(
      { error: "Failed to load student directory." },
      { status: 500 }
    );
  }
}
