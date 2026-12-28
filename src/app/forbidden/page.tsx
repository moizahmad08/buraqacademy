import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo />
        <ThemeSwitcher />
      </div>
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Access Refused (403)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-[#475569]">
            You do not have permission to open this page. Administrative routes
            and private student records are strictly protected on the server.
          </p>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "primary" }), "w-full")}
          >
            Return to Home
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
