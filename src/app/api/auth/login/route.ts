import { NextRequest, NextResponse } from "next/server";
import { AccountStatus, AttemptStatus, LoginOutcome } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import { isPhoneLike, normalizePhoneNumber } from "@/lib/phone";
import { verifyPassword } from "@/lib/password";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createSingleDatabaseSession,
  detectDeviceType,
} from "@/lib/auth";
import { getPostLoginRedirectPath } from "@/lib/rbac";
import {
  evaluateLoginAnomalies,
  extractApproxLocation,
} from "@/lib/login-anomaly";

const ACTIVE_EXAM_INACTIVITY_MS = 90 * 1000; // 90 seconds per ADR-004

function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip") || null;
}

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request) || "unknown";
    const ipOrNull = ip === "unknown" ? null : ip;
    const userAgent = request.headers.get("user-agent");
    const deviceType = detectDeviceType(userAgent);
    const approxLocation = extractApproxLocation(request.headers);
    const now = new Date();

    const rate = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please enter your phone number or email and password.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { identifier, password } = parsed.data;
    const normalizedPhone = isPhoneLike(identifier)
      ? normalizePhoneNumber(identifier)
      : null;

    const user = await prisma.user.findFirst({
      where: normalizedPhone
        ? { phoneE164: normalizedPhone }
        : { email: identifier.toLowerCase() },
      include: {
        accounts: {
          where: { providerId: "credential" },
          take: 1,
        },
        student: {
          select: { id: true },
        },
      },
    });

    const credentialHash = user?.accounts[0]?.password;
    const passwordMatches =
      user && credentialHash
        ? await verifyPassword(password, credentialHash)
        : false;

    if (!user || !passwordMatches) {
      await prisma.loginLog
        .create({
          data: {
            userId: user?.id ?? null,
            identifierUsed: identifier,
            outcome: LoginOutcome.INVALID_CREDENTIALS,
            deviceType,
            userAgent,
            ipAddress: ipOrNull,
            approxLocation,
          },
        })
        .catch(() => {});

      return NextResponse.json(
        { error: "Invalid phone number/email or password." },
        { status: 401 }
      );
    }

    if (user.accountStatus === AccountStatus.SUSPENDED) {
      await prisma.loginLog.create({
        data: {
          userId: user.id,
          identifierUsed: identifier,
          outcome: LoginOutcome.BLOCKED_SUSPENDED,
          deviceType,
          userAgent,
          ipAddress: ipOrNull,
          approxLocation,
        },
      });

      return NextResponse.json(
        {
          error:
            "This account has been suspended. Please contact Buraq Academy administration.",
        },
        { status: 403 }
      );
    }

    // Fetch recent login logs (last 2 hours) for anomaly detection
    const recentLogs = await prisma.loginLog.findMany({
      where: {
        userId: user.id,
        createdAt: { gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        outcome: true,
        deviceType: true,
        ipAddress: true,
        approxLocation: true,
        createdAt: true,
      },
    });

    // Refuse second login while an exam attempt is actively running (ADR-004)
    if (user.student) {
      const runningAttempt = await prisma.examAttempt.findFirst({
        where: {
          studentId: user.student.id,
          status: AttemptStatus.IN_PROGRESS,
          deadlineAt: { gt: now },
        },
        select: { id: true, lastHeartbeatAt: true },
      });

      if (
        runningAttempt &&
        now.getTime() - runningAttempt.lastHeartbeatAt.getTime() <
          ACTIVE_EXAM_INACTIVITY_MS
      ) {
        const anomaly = evaluateLoginAnomalies(recentLogs, {
          outcome: LoginOutcome.BLOCKED_ACTIVE_EXAM,
          deviceType,
          ipAddress: ipOrNull,
          approxLocation,
          createdAt: now,
        });

        await prisma.$transaction([
          prisma.loginLog.create({
            data: {
              userId: user.id,
              identifierUsed: identifier,
              outcome: LoginOutcome.BLOCKED_ACTIVE_EXAM,
              deviceType,
              userAgent,
              ipAddress: ipOrNull,
              approxLocation,
              flaggedAnomaly: true,
            },
          }),
          prisma.user.update({
            where: { id: user.id },
            data: {
              isSuspicious: true,
              suspiciousReason:
                anomaly.summary ||
                "Conflicting login attempted while an exam is running",
            },
          }),
        ]);

        return NextResponse.json(
          {
            error:
              "An exam attempt is currently running on another session. Please finish it there, wait 90 seconds if your device disconnected, or contact an admin.",
          },
          { status: 409 }
        );
      }
    }

    // Revoke any previous session and create a single new DB session
    await createSingleDatabaseSession({
      userId: user.id,
      ipAddress: ipOrNull,
      userAgent,
    });

    const anomaly = evaluateLoginAnomalies(recentLogs, {
      outcome: LoginOutcome.SUCCESS,
      deviceType,
      ipAddress: ipOrNull,
      approxLocation,
      createdAt: now,
    });

    await prisma.loginLog.create({
      data: {
        userId: user.id,
        identifierUsed: identifier,
        outcome: LoginOutcome.SUCCESS,
        deviceType,
        userAgent,
        ipAddress: ipOrNull,
        approxLocation,
        flaggedAnomaly: anomaly.flagged,
      },
    });

    if (anomaly.flagged && user.role === "STUDENT") {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          isSuspicious: true,
          suspiciousReason: anomaly.summary,
        },
      });
    }

    const redirectTo = getPostLoginRedirectPath({
      role: user.role,
      accountStatus: user.accountStatus,
    });

    return NextResponse.json({
      message: "Signed in successfully.",
      role: user.role,
      accountStatus: user.accountStatus,
      redirectTo,
    });
  } catch (error) {
    console.error("[API /auth/login] Error:", error);
    return NextResponse.json(
      {
        error:
          "Unable to sign in right now. Ensure the database is connected and try again.",
      },
      { status: 500 }
    );
  }
}
