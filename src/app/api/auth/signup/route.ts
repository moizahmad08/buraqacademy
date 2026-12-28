import { NextRequest, NextResponse } from "next/server";
import { AccountStatus, EnrollmentStatus, UserRole } from "@prisma/client";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validation";
import { normalizePhoneNumber } from "@/lib/phone";
import { hashPassword } from "@/lib/password";
import { checkRateLimit } from "@/lib/rate-limit";
import { createSingleDatabaseSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { notifyAdminsOfNewSignup } from "@/lib/notifications";

function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip") || null;
}

function generateStudentCode(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `BQ-${year}-${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request) || "unknown";
    const rate = checkRateLimit(`signup:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: "Too many signup attempts. Please try again shortly.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check the highlighted fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { fullName, phone, email, password, courseSlug } = parsed.data;
    const phoneE164 = normalizePhoneNumber(phone);

    if (!phoneE164) {
      return NextResponse.json(
        {
          error: "Enter a valid mobile number.",
          fieldErrors: { phone: ["Enter a valid mobile number."] },
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ phoneE164 }, { email }],
      },
      select: { phoneE164: true, email: true },
    });

    if (existing) {
      if (existing.phoneE164 === phoneE164) {
        return NextResponse.json(
          {
            error: "An account with this mobile number already exists. Please log in instead.",
            fieldErrors: { phone: ["This mobile number is already registered."] },
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          error: "An account with this email address already exists. Please log in instead.",
          fieldErrors: { email: ["This email address is already registered."] },
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const studentCode = generateStudentCode();

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: fullName,
          email,
          phoneE164,
          role: UserRole.STUDENT,
          accountStatus: AccountStatus.PENDING_PAYMENT,
          accounts: {
            create: {
              accountId: email,
              providerId: "credential",
              password: passwordHash,
            },
          },
          student: {
            create: {
              studentCode,
            },
          },
        },
        include: {
          student: true,
        },
      });

      if (courseSlug && createdUser.student) {
        const course = await tx.course.findUnique({
          where: { slug: courseSlug },
          select: { id: true },
        });
        if (course) {
          await tx.enrollment.create({
            data: {
              studentId: createdUser.student.id,
              courseId: course.id,
              status: EnrollmentStatus.PENDING_PAYMENT,
            },
          });
        }
      }

      return createdUser;
    });

    await createSingleDatabaseSession({
      userId: user.id,
      ipAddress: ip === "unknown" ? null : ip,
      userAgent: request.headers.get("user-agent"),
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "STUDENT_SIGNUP",
      entityType: "user",
      entityId: user.id,
      metadata: {
        phoneE164,
        email,
        studentCode,
        accountStatus: AccountStatus.PENDING_PAYMENT,
      },
      ipAddress: ip === "unknown" ? null : ip,
    });

    // Fire-and-forget admin notification (does not block signup response)
    notifyAdminsOfNewSignup({
      studentName: fullName,
      studentPhone: phoneE164,
      studentEmail: email,
    }).catch((err) => {
      console.error("[Signup] Admin notification error:", err);
    });

    return NextResponse.json(
      {
        message: "Account created in Pending Payment state.",
        accountStatus: AccountStatus.PENDING_PAYMENT,
        redirectTo: "/payment-status",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /auth/signup] Error:", error);
    return NextResponse.json(
      {
        error:
          "Unable to complete signup right now. Ensure the database is connected and try again.",
      },
      { status: 500 }
    );
  }
}
