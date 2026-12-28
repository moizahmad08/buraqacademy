import { NextResponse } from "next/server";
import { EnrollmentStatus } from "@prisma/client";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel, canAccessPaidStudentPortal } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { getPrivateReceiptBytes } from "@/lib/r2-storage";

/**
 * Streams a private uploaded PDF note strictly to Admins or eligible Active Students
 * enrolled in the resource's course (or if the resource is marked `isPublicFree`).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  try {
    const session = await getServerSession();
    const { resourceId } = await context.params;

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: {
        id: true,
        title: true,
        courseId: true,
        r2ObjectKey: true,
        isPublicFree: true,
        isPublished: true,
      },
    });

    if (!resource || !resource.r2ObjectKey || !resource.isPublished) {
      return NextResponse.json({ error: "PDF note not found." }, { status: 404 });
    }

    if (!resource.isPublicFree) {
      if (!session) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
      }
      const isAdmin = canAccessAdminPanel(session.user);
      if (!isAdmin) {
        if (!canAccessPaidStudentPortal(session.user) || !session.user.studentId) {
          return NextResponse.json(
            { error: "Approved student account required to access paid notes." },
            { status: 403 }
          );
        }
        if (resource.courseId) {
          const enrolled = await prisma.enrollment.findFirst({
            where: {
              studentId: session.user.studentId,
              courseId: resource.courseId,
              status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.WAIVED] },
            },
            select: { id: true },
          });
          if (!enrolled) {
            return NextResponse.json(
              { error: "You are not enrolled in the course for these notes." },
              { status: 403 }
            );
          }
        }
      }
    }

    const bytes = await getPrivateReceiptBytes(resource.r2ObjectKey);
    const safeFilename =
      resource.title.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) + ".pdf";

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFilename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[API /student/resources/download GET] Error:", error);
    return NextResponse.json(
      { error: "Unable to load PDF notes." },
      { status: 500 }
    );
  }
}
