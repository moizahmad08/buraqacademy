import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { examEventSchema } from "@/lib/exam-validation";

/**
 * Logs suspicious or notable exam-screen events (tab switches, fullscreen exits)
 * for human admin review — NEVER applies automatic penalties.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || !canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { attemptId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = examEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event payload." }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: { studentId: true },
    });
    if (!attempt || attempt.studentId !== session.user.studentId) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    await prisma.examEvent.create({
      data: {
        attemptId,
        eventType: parsed.data.eventType,
        metadataJson:
          (parsed.data.metadata as Prisma.InputJsonValue | undefined) ??
          undefined,
      },
    });

    return NextResponse.json({ logged: true }, { status: 201 });
  } catch (error) {
    console.error("[API /student/attempts/events POST] Error:", error);
    return NextResponse.json({ error: "Failed to log event." }, { status: 500 });
  }
}
