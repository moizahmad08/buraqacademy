import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const { resourceId } = await context.params;
    const existing = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, title: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    await prisma.resource.delete({ where: { id: resourceId } });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "RESOURCE_DELETED",
      entityType: "resource",
      entityId: resourceId,
      metadata: { title: existing.title },
    });

    return NextResponse.json({ message: `Deleted "${existing.title}".` });
  } catch (error) {
    console.error("[API /admin/resources DELETE] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete resource." },
      { status: 500 }
    );
  }
}
