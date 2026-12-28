import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

/**
 * Lightweight session verification endpoint used by portals and CBT screens
 * to detect immediately if a newer login revoked the current session.
 */
export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { authenticated: false, reason: "SESSION_INVALID_OR_REVOKED" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      sessionId: session.sessionId,
      user: {
        id: session.user.id,
        name: session.user.name,
        role: session.user.role,
        accountStatus: session.user.accountStatus,
        studentCode: session.user.studentCode,
      },
    });
  } catch (error) {
    console.error("[API /auth/session] Error:", error);
    return NextResponse.json(
      { authenticated: false, error: "Session verification failed." },
      { status: 500 }
    );
  }
}
