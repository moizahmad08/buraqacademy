import { Suspense } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/badge";
import { AuroraBackground } from "@/components/reactbits/aurora-background";
import { AnimatedContent } from "@/components/reactbits/animated-content";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignupForm } from "@/components/auth/signup-form";

export default function SignupPage() {
  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 transition-colors duration-500"
      style={{ backgroundColor: "var(--theme-hero-bg)" }}
    >
      <AuroraBackground />
      <div className="absolute right-4 top-4 z-20">
        <ThemeSwitcher onDarkBg />
      </div>

      <AnimatedContent className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="mb-6">
          <BrandLogo darkText={false} />
        </div>

        <Card className="w-full border-white/15 bg-white/95 shadow-2xl backdrop-blur-md">
          <CardHeader>
            <div className="mb-2 flex items-center justify-between">
              <Badge variant="blue">Step 1 of 3</Badge>
              <span className="text-xs font-medium text-[#475569]">
                Pending Payment State
              </span>
            </div>
            <CardTitle className="text-2xl">Create Student Account</CardTitle>
            <CardDescription>
              Sign up to view payment instructions. Portal access opens after
              admin approval of your payment receipt.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <div className="h-80 animate-pulse rounded-lg bg-[#F1F5F9]" />
              }
            >
              <SignupForm />
            </Suspense>
          </CardContent>
        </Card>
      </AnimatedContent>
    </div>
  );
}
