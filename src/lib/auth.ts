import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import type { AccountStatus, UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "buraq_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/**
 * Better Auth instance backed by PostgreSQL + Prisma database sessions.
 * Exposed via /api/auth/[...all] and integrated with our custom phone/email
 * single-session enforcement helpers below.
 */
export const betterAuthInstance = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret:
    process.env.BETTER_AUTH_SECRET ||
    "dev-only-change-before-production-32chars!",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function detectDeviceType(userAgent: string | null | undefined): string {
  if (!userAgent) return "UNKNOWN";
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return "TABLET";
  if (/mobi|android|iphone|ipod/.test(ua)) return "MOBILE";
  if (/windows|macintosh|linux/.test(ua)) return "DESKTOP";
  return "UNKNOWN";
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phoneE164: string;
  role: UserRole;
  accountStatus: AccountStatus;
  studentId: string | null;
  studentCode: string | null;
}

export interface ServerSession {
  sessionId: string;
  expiresAt: Date;
  user: SessionUser;
}

/**
 * Revokes all active sessions for a user and creates a single new database session.
 * Sets an HttpOnly, SameSite=Lax cookie containing the raw token (hashed in DB).
 */
export async function createSingleDatabaseSession(params: {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ sessionId: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);
  const deviceType = detectDeviceType(params.userAgent);

  const created = await prisma.$transaction(async (tx) => {
    await tx.session.updateMany({
      where: {
        userId: params.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokedReason: "NEW_LOGIN",
      },
    });

    return tx.session.create({
      data: {
        userId: params.userId,
        token: tokenHash,
        expiresAt,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
        deviceType,
      },
    });
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.BETTER_AUTH_URL || "").startsWith("https://"),
    path: "/",
    expires: expiresAt,
  });

  return { sessionId: created.id, expiresAt };
}

/**
 * Reads and verifies the current database session on the server.
 * Returns null if missing, revoked, or expired.
 */
export async function getServerSession(): Promise<ServerSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { token: tokenHash },
    include: {
      user: {
        include: {
          student: {
            select: { id: true, studentCode: true },
          },
        },
      },
    },
  });

  if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
    return null;
  }

  return {
    sessionId: session.id,
    expiresAt: session.expiresAt,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      phoneE164: session.user.phoneE164,
      role: session.user.role,
      accountStatus: session.user.accountStatus,
      studentId: session.user.student?.id ?? null,
      studentCode: session.user.student?.studentCode ?? null,
    },
  };
}

export async function revokeCurrentSession(reason = "USER_LOGOUT"): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await prisma.session.updateMany({
      where: { token: tokenHash, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}
