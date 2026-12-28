import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/auth/logout-button";
import { StudentSecurityConsole } from "@/components/admin/student-security-console";

export default async function AdminStudentsPage() {
  await requireAdminPage();

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <Badge variant="navy">STUDENTS &amp; SECURITY</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Admin Overview
            </Link>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">
            Student Management &amp; Suspicious Accounts
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Monitor single-session enforcement, review flagged sharing patterns,
            clear exam locks, issue temporary passwords, or suspend accounts.
            Every action is audited.
          </p>
        </div>

        <StudentSecurityConsole />
      </div>
    </div>
  );
}
