"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { ThemeSwitcher } from "./theme-switcher";
import { buttonVariants } from "./ui/button";
import { useAcademyTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#features", label: "Platform" },
  { href: "/#courses", label: "Course" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/demo-test", label: "Free Demo" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDarkTheme } = useAcademyTheme();

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-300"
      style={{
        backgroundColor: "var(--theme-nav-bg)",
        borderColor: "var(--theme-card-border)",
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-link-underline text-sm font-semibold transition-colors duration-200"
              style={{ color: "var(--theme-ink-secondary)" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeSwitcher />

          <div className="hidden items-center gap-2 sm:flex">
            <Link
              href="/login"
              className={cn(
                buttonVariants({
                  variant: isDarkTheme ? "outlineLight" : "outline",
                  size: "sm",
                })
              )}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className={cn(buttonVariants({ variant: "gold", size: "sm" }))}
            >
              Sign up
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:hidden">
            <Link
              href="/login"
              className={cn(
                buttonVariants({
                  variant: isDarkTheme ? "outlineLight" : "outline",
                  size: "sm",
                })
              )}
            >
              Log in
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border"
              style={{
                borderColor: "var(--theme-card-border)",
                color: "var(--theme-ink-primary)",
              }}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="border-t px-4 pb-5 pt-3 lg:hidden"
          style={{
            backgroundColor: "var(--theme-card-bg)",
            borderColor: "var(--theme-card-border)",
          }}
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold"
                style={{ color: "var(--theme-ink-primary)" }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href="/demo-test"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({
                  variant: isDarkTheme ? "outlineLight" : "outline",
                  size: "default",
                }),
                "w-full"
              )}
            >
              Free Demo
            </Link>
            <Link
              href="/signup"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({ variant: "gold", size: "default" }),
                "w-full"
              )}
            >
              Sign up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
