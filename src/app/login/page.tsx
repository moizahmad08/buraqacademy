import { Suspense } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { AuroraBackground } from "@/components/reactbits/aurora-background";
import { AnimatedContent } from "@/components/reactbits/animated-content";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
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
            <CardTitle className="text-2xl">Log in to Buraq Academy</CardTitle>
            <CardDescription>
              Sign in with your registered mobile number or email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <div className="h-64 animate-pulse rounded-lg bg-[#F1F5F9]" />
              }
            >
              <LoginForm />
            </Suspense>
          </CardContent>
        </Card>
      </AnimatedContent>
    </div>
  );
}
