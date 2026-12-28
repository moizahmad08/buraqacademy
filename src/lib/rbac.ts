import { redirect } from "next/navigation";
import { getServerSession, type ServerSession } from "./auth";

export type RoleLike = "ADMIN" | "STUDENT" | "FINANCE" | "TEACHER";
export type AccountStatusLike =
  | "PENDING_PAYMENT"
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "REJECTED"
  | "SUSPENDED";

export interface AuthSubject {
  role: RoleLike;
  accountStatus: AccountStatusLike;
}

/**
 * Pure RBAC policy predicates (unit-tested independently of DB/Next cookies).
 */
export function canAccessAdminPanel(subject: AuthSubject | null): boolean {
  if (!subject) return false;
  return subject.role === "ADMIN" && subject.accountStatus === "ACTIVE";
}

export function canViewPaymentReceipts(subject: AuthSubject | null): boolean {
  if (!subject) return false;
  return (
    (subject.role === "ADMIN" || subject.role === "FINANCE") &&
    subject.accountStatus === "ACTIVE"
  );
}

export function canAccessPaidStudentPortal(
  subject: AuthSubject | null
): boolean {
  if (!subject) return false;
  return subject.role === "STUDENT" && subject.accountStatus === "ACTIVE";
}

export function getPostLoginRedirectPath(subject: AuthSubject): string {
  if (subject.role === "ADMIN") {
    return "/admin";
  }
  if (subject.accountStatus === "ACTIVE") {
    return "/portal";
  }
  return "/payment-status";
}

/**
 * Server-side route guards for App Router pages.
 */
export async function requireAdminPage(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/admin");
  }
  if (!canAccessAdminPanel(session.user)) {
    redirect("/forbidden");
  }
  return session;
}

export async function requireActiveStudentPage(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/portal");
  }
  if (session.user.role !== "STUDENT") {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/forbidden");
  }
  if (!canAccessPaidStudentPortal(session.user)) {
    redirect("/payment-status");
  }
  return session;
}

export async function requireAuthenticatedPage(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
