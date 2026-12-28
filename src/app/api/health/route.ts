import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "buraq-academy",
    phase: "Phase 1 — Foundation",
    timestamp: new Date().toISOString(),
  });
}
