import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { createTopicSchema } from "@/lib/question-validation";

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
    const parsed = createTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid topic details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const topic = await prisma.topic.create({
      data: {
        subjectId: parsed.data.subjectId,
        name: parsed.data.name,
      },
    });

    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    console.error("[API /admin/topics POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create topic." },
      { status: 500 }
    );
  }
}
