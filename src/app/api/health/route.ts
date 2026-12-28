import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const checkDb = request.nextUrl.searchParams.get("db") === "1";

  if (!checkDb) {
    return NextResponse.json({
      status: "ok",
      service: "buraq-academy",
      phase: "Phase 1 — Foundation",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const users = await prisma.user.count();
    return NextResponse.json({
      status: "ok",
      db: "connected",
      transport: process.env.DATABASE_URL?.includes(".neon.tech")
        ? "neon-https-ws"
        : "postgres-tcp",
      users,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "UNKNOWN";
    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
        code,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
