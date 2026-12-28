import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { createSubjectSchema } from "@/lib/question-validation";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const subjects = await prisma.subject.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        topics: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true },
        },
        _count: {
          select: { questions: true },
        },
      },
    });

    return NextResponse.json({ subjects });
  } catch (error) {
    console.error("[API /admin/subjects GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load subjects." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = createSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid subject details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existing = await prisma.subject.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Subject code "${parsed.data.code}" already exists.` },
        { status: 409 }
      );
    }

    const subject = await prisma.subject.create({
      data: {
        name: parsed.data.name,
        code: parsed.data.code,
        defaultDirection: parsed.data.defaultDirection,
      },
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    console.error("[API /admin/subjects POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create subject." },
      { status: 500 }
    );
  }
}
