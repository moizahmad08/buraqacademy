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
    const dbUrl = process.env.DATABASE_URL ?? "";
    const code =
      err && typeof err === "object"
        ? "errorCode" in err
          ? String((err as { errorCode?: unknown }).errorCode)
          : "code" in err
          ? String((err as { code?: unknown }).code)
          : "UNKNOWN"
        : "UNKNOWN";
    const rawMessage =
      err instanceof Error ? err.message : String(err ?? "Unknown error");
    const safeMessage = rawMessage
      .replace(/postgres(ql)?:\/\/[^\s"']+/gi, "[REDACTED_URL]")
      .slice(0, 300);

    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        hasDatabaseUrl: Boolean(dbUrl),
        isNeonHost: dbUrl.includes(".neon.tech"),
        hasQuotes: dbUrl.startsWith('"') || dbUrl.startsWith("'"),
        code,
        errorName: err instanceof Error ? err.name : typeof err,
        message: safeMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
