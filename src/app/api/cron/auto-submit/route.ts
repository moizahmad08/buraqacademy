import { NextRequest, NextResponse } from "next/server";
import { sweepExpiredExamAttempts } from "@/lib/auto-submit";

/**
 * Cron-triggered auto-submit endpoint for Hostinger Web Hosting (where no separate
 * systemd worker process runs). Protect with `CRON_SECRET` in environment variables.
 *
 * Hostinger Cron Job example (every 1-5 minutes):
 *   curl -fsS "https://yourdomain.com/api/cron/auto-submit?secret=YOUR_CRON_SECRET"
 */
export async function GET(request: NextRequest) {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 503 }
    );
  }

  const headerSecret = request.headers.get("x-cron-secret")?.trim();
  const querySecret = request.nextUrl.searchParams.get("secret")?.trim();
  const provided = headerSecret || querySecret;

  if (!provided || provided !== configuredSecret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const autoSubmittedCount = await sweepExpiredExamAttempts();
    return NextResponse.json({
      ok: true,
      autoSubmittedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API /cron/auto-submit] Error:", error);
    return NextResponse.json(
      { error: "Auto-submit sweep failed." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
