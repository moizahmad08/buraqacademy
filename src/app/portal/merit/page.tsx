import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireActiveStudentPage } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LogoutButton } from "@/components/auth/logout-button";
import { MeritCalculatorClient } from "@/components/portal/merit-calculator-client";
import {
  DEMO_MERIT_FORMULA,
  type MeritComponentSpec,
  type MeritFormulaSpec,
} from "@/lib/merit-calculator";

export default async function StudentMeritPage() {
  await requireActiveStudentPage();

  const dbFormula = await prisma.meritFormulaVersion.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  const formula: MeritFormulaSpec = dbFormula
    ? {
        versionLabel: dbFormula.versionLabel,
        title: dbFormula.title,
        sourceName: dbFormula.sourceName,
        effectiveDate: dbFormula.effectiveDate.toISOString().slice(0, 10),
        disclaimerText: dbFormula.disclaimerText,
        isDemoPlaceholder: dbFormula.isDemoPlaceholder,
        components:
          (dbFormula.formulaConfigJson as unknown as MeritComponentSpec[]) ||
          DEMO_MERIT_FORMULA.components,
      }
    : DEMO_MERIT_FORMULA;

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Portal
            </Link>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>

        <MeritCalculatorClient formula={formula} />
      </div>
    </div>
  );
}
