import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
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
    const logs = await prisma.loginLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        identifierUsed: true,
        outcome: true,
        deviceType: true,
        ipAddress: true,
        approxLocation: true,
        flaggedAnomaly: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("[API /admin/students/logs] Error:", error);
    return NextResponse.json(
      { error: "Failed to load login logs." },
      { status: 500 }
    );
  }
}
