import { NextRequest, NextResponse } from "next/server";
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
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const actionFilter = (request.nextUrl.searchParams.get("action") || "").trim();

    const logs = await prisma.auditLog.findMany({
      where: actionFilter
        ? { action: { contains: actionFilter, mode: "insensitive" } }
        : {},
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        actor: {
          select: { name: true, email: true, role: true },
        },
      },
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("[API /admin/audit-logs GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load audit logs." },
      { status: 500 }
    );
  }
}
