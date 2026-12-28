import { NextRequest, NextResponse } from "next/server";
import {
  AccountStatus,
  AttemptStatus,
  EnrollmentStatus,
  ExamEventType,
  UserRole,
} from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { adminStudentActionSchema } from "@/lib/student-admin-validation";
import { generateTemporaryPassword } from "@/lib/login-anomaly";
import { hashPassword } from "@/lib/password";
import { writeAuditLog } from "@/lib/audit";

function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return request.headers.get("x-real-ip") || null;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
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

    const { userId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = adminStudentActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid action or missing audit reason.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        student: { select: { id: true } },
      },
    });

    if (!target || target.role !== UserRole.STUDENT) {
      return NextResponse.json({ error: "Student account not found." }, { status: 404 });
    }

    const { action, reason } = parsed.data;
    const now = new Date();
    const ipAddress = extractClientIp(request);

    if (action === "END_SESSIONS") {
      const revoked = await prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now, revokedReason: "ADMIN_END_SESSION" },
      });

      await writeAuditLog({
        actorUserId: session.user.id,
        action: "ADMIN_END_SESSIONS",
        entityType: "user",
        entityId: userId,
        reason: reason || "Admin ended active sessions",
        metadata: { sessionsRevoked: revoked.count },
        ipAddress,
      });

      return NextResponse.json({
        message: `Ended ${revoked.count} active session(s) for ${target.name}.`,
      });
    }

    if (action === "CLEAR_EXAM_LOCK") {
      const staleHeartbeat = new Date(now.getTime() - 10 * 60 * 1000);
      let clearedCount = 0;

      await prisma.$transaction(async (tx) => {
        await tx.session.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: now, revokedReason: "ADMIN_CLEAR_EXAM_LOCK" },
        });

        if (target.student) {
          const running = await tx.examAttempt.findMany({
            where: {
              studentId: target.student.id,
              status: AttemptStatus.IN_PROGRESS,
            },
            select: { id: true },
          });

          clearedCount = running.length;

          for (const attempt of running) {
            await tx.examAttempt.update({
              where: { id: attempt.id },
              data: {
                activeSessionId: null,
                lastHeartbeatAt: staleHeartbeat,
              },
            });

            await tx.examEvent.create({
              data: {
                attemptId: attempt.id,
                eventType: ExamEventType.ADMIN_LOCK_CLEARED,
                metadataJson: {
                  clearedByAdminId: session.user.id,
                  reason: reason || "Admin cleared exam lock",
                },
              },
            });
          }
        }
      });

      await writeAuditLog({
        actorUserId: session.user.id,
        action: "ADMIN_CLEAR_EXAM_LOCK",
        entityType: "user",
        entityId: userId,
        reason: reason || "Admin cleared exam session lock",
        metadata: { attemptsCleared: clearedCount },
        ipAddress,
      });

      return NextResponse.json({
        message: `Cleared active sessions and ${clearedCount} running exam lock(s). The student can now log in and resume (exam timer continues).`,
      });
    }

    if (action === "SUSPEND") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { accountStatus: AccountStatus.SUSPENDED },
        }),
        prisma.session.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: now, revokedReason: "ACCOUNT_SUSPENDED" },
        }),
      ]);

      await writeAuditLog({
        actorUserId: session.user.id,
        action: "USER_SUSPENDED",
        entityType: "user",
        entityId: userId,
        reason: reason!,
        metadata: { previousStatus: target.accountStatus },
        ipAddress,
      });

      return NextResponse.json({
        message: `${target.name} has been suspended and all active sessions were ended.`,
      });
    }

    if (action === "UNSUSPEND") {
      const hasActiveEnrollment = target.student
        ? (await prisma.enrollment.count({
            where: {
              studentId: target.student.id,
              status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
            },
          })) > 0
        : false;

      const restoredStatus = hasActiveEnrollment
        ? AccountStatus.ACTIVE
        : AccountStatus.PENDING_PAYMENT;

      await prisma.user.update({
        where: { id: userId },
        data: { accountStatus: restoredStatus },
      });

      await writeAuditLog({
        actorUserId: session.user.id,
        action: "USER_UNSUSPENDED",
        entityType: "user",
        entityId: userId,
        reason: reason!,
        metadata: { restoredStatus },
        ipAddress,
      });

      return NextResponse.json({
        message: `${target.name} restored to ${restoredStatus.replace("_", " ")} state.`,
      });
    }

    if (action === "RESET_PASSWORD") {
      const temporaryPassword = generateTemporaryPassword();
      const newHash = await hashPassword(temporaryPassword);

      await prisma.$transaction(async (tx) => {
        const existingAccount = await tx.account.findFirst({
          where: { userId, providerId: "credential" },
          select: { id: true },
        });

        if (existingAccount) {
          await tx.account.update({
            where: { id: existingAccount.id },
            data: { password: newHash },
          });
        } else {
          await tx.account.create({
            data: {
              userId,
              accountId: target.email,
              providerId: "credential",
              password: newHash,
            },
          });
        }

        await tx.user.update({
          where: { id: userId },
          data: { mustChangePassword: true },
        });

        await tx.session.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: now, revokedReason: "ADMIN_PASSWORD_RESET" },
        });
      });

      await writeAuditLog({
        actorUserId: session.user.id,
        action: "ADMIN_TEMP_PASSWORD_ISSUED",
        entityType: "user",
        entityId: userId,
        reason: reason!,
        metadata: { mustChangePassword: true },
        ipAddress,
      });

      return NextResponse.json({
        message:
          "Temporary password generated and active sessions ended. Share it securely with the student once (it will not be shown again).",
        temporaryPassword,
      });
    }

    // CLEAR_SUSPICIOUS_FLAG
    await prisma.user.update({
      where: { id: userId },
      data: {
        isSuspicious: false,
        suspiciousReason: null,
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "SUSPICIOUS_FLAG_CLEARED",
      entityType: "user",
      entityId: userId,
      reason: reason!,
      metadata: { previousReason: target.suspiciousReason },
      ipAddress,
    });

    return NextResponse.json({
      message: `Suspicious flag cleared for ${target.name}.`,
    });
  } catch (error) {
    console.error("[API /admin/students/actions] Error:", error);
    return NextResponse.json(
      { error: "Failed to execute student management action." },
      { status: 500 }
    );
  }
}
