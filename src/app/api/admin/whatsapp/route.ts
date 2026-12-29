import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import {
  getWhatsAppConnectionState,
  sendWhatsAppMessage,
} from "@/lib/whatsapp";

const testWhatsAppSchema = z.object({
  phone: z.string().trim().min(10, "Enter a valid phone number.").max(25),
  message: z
    .string()
    .trim()
    .min(2, "Enter a message.")
    .max(1000)
    .default(
      "Assalam-o-Alaikum! This is a test notification from Buraq Academy WhatsApp integration."
    ),
});

export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.role !== UserRole.ADMIN) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const status = await getWhatsAppConnectionState();
  return NextResponse.json(status);
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session || session.user.role !== UserRole.ADMIN) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = testWhatsAppSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid phone number or message.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = await sendWhatsAppMessage({
    to: parsed.data.phone,
    text: parsed.data.message,
  });

  if (!result.sent) {
    return NextResponse.json(
      {
        sent: false,
        error:
          result.error ||
          "WhatsApp message could not be delivered. Check if the Evolution API instance is connected.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    sent: true,
    message: "WhatsApp test notification delivered.",
  });
}
