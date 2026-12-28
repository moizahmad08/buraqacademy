import { NextResponse } from "next/server";
import { revokeCurrentSession } from "@/lib/auth";

export async function POST() {
  try {
    await revokeCurrentSession("USER_LOGOUT");
    return NextResponse.json({ message: "Logged out." });
  } catch (error) {
    console.error("[API /auth/logout] Error:", error);
    return NextResponse.json(
      { error: "Failed to log out cleanly." },
      { status: 500 }
    );
  }
}
