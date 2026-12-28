import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/auth/logout-button";
import { LiveMonitorConsole } from "@/components/admin/live-monitor-console";

export default async function AdminMonitoringPage() {
  await requireAdminPage();

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <Badge variant="navy">MONITORING &amp; AUDIT LOG</Badge>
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
            Live Exam Monitoring &amp; Full Audit Log
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Monitor active timed CBT sessions, review flagged exam events, and
            inspect every sensitive administrative action.
          </p>
        </div>

        <LiveMonitorConsole />
      </div>
    </div>
  );
}
