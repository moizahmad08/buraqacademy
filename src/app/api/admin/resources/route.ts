import { NextRequest, NextResponse } from "next/server";
import { ResourceType } from "@prisma/client";
import { randomUUID } from "crypto";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { putPrivateReceiptObject } from "@/lib/r2-storage";
import { sanitizeFilename } from "@/lib/file-validation";
import { writeAuditLog } from "@/lib/audit";

const MAX_NOTE_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

const resourceMetaSchema = z.object({
  courseId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  resourceType: z.enum(["NOTE_PDF", "RECORDED_LECTURE", "LIVE_CLASS_LINK"]),
  externalUrl: z
    .string()
    .trim()
    .url("Enter a valid https:// URL.")
    .optional()
    .nullable(),
  scheduledAt: z.string().optional().nullable(),
  isPublicFree: z.boolean().default(false),
});

function isPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!canAccessAdminPanel(session.user)) {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const [resources, courses] = await Promise.all([
      prisma.resource.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.course.findMany({
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        select: { id: true, title: true },
      }),
    ]);

    return NextResponse.json({ resources, courses });
  } catch (error) {
    console.error("[API /admin/resources GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load resources." },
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

    const contentType = request.headers.get("content-type") || "";
    let rawMeta: Record<string, unknown>;
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileEntry = formData.get("file");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        uploadedFile = fileEntry;
      }
      const rawUrl = String(formData.get("externalUrl") || "").trim();
      const rawCourseId = String(formData.get("courseId") || "").trim();
      const rawScheduled = String(formData.get("scheduledAt") || "").trim();
      const rawDesc = String(formData.get("description") || "").trim();

      rawMeta = {
        title: String(formData.get("title") || ""),
        description: rawDesc || null,
        resourceType: String(formData.get("resourceType") || "NOTE_PDF"),
        courseId: rawCourseId || null,
        externalUrl: rawUrl || null,
        scheduledAt: rawScheduled || null,
        isPublicFree: formData.get("isPublicFree") === "true",
      };
    } else {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") {
        return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
      }
      rawMeta = body as Record<string, unknown>;
    }

    const parsed = resourceMetaSchema.safeParse(rawMeta);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check the resource details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let r2ObjectKey: string | null = null;

    if (uploadedFile) {
      if (uploadedFile.size > MAX_NOTE_PDF_BYTES) {
        return NextResponse.json(
          { error: "PDF file is too large. Maximum size is 25 MB." },
          { status: 400 }
        );
      }
      const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
      if (!isPdfMagicBytes(bytes)) {
        return NextResponse.json(
          { error: "Only genuine PDF (.pdf) files can be uploaded for notes." },
          { status: 400 }
        );
      }
      const cleanName = sanitizeFilename(uploadedFile.name).replace(/\.pdf$/i, "");
      r2ObjectKey = `resources/${d.courseId || "general"}/${randomUUID()}-${cleanName}.pdf`;
      await putPrivateReceiptObject({
        objectKey: r2ObjectKey,
        body: bytes,
        contentType: "application/pdf",
      });
    } else if (!d.externalUrl) {
      return NextResponse.json(
        {
          error:
            d.resourceType === "NOTE_PDF"
              ? "Please upload a PDF file or enter a valid PDF link."
              : "Please enter a valid lecture or live-class URL.",
        },
        { status: 400 }
      );
    }

    const scheduledDate =
      d.scheduledAt && !Number.isNaN(Date.parse(d.scheduledAt))
        ? new Date(d.scheduledAt)
        : null;

    const resource = await prisma.resource.create({
      data: {
        courseId: d.courseId ?? null,
        title: d.title,
        description: d.description ?? null,
        resourceType: d.resourceType as ResourceType,
        r2ObjectKey,
        externalUrl: d.externalUrl ?? null,
        scheduledAt: scheduledDate,
        isPublicFree: d.isPublicFree,
        isPublished: true,
      },
      include: {
        course: { select: { id: true, title: true } },
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "RESOURCE_CREATED",
      entityType: "resource",
      entityId: resource.id,
      metadata: {
        title: resource.title,
        resourceType: resource.resourceType,
        hasUploadedPdf: Boolean(r2ObjectKey),
      },
    });

    return NextResponse.json(
      {
        message: `"${resource.title}" published successfully.`,
        resource,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /admin/resources POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to publish study resource." },
      { status: 500 }
    );
  }
}
