"use client";

import Link from "next/link";
import { useAcademyTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  darkText?: boolean;
  className?: string;
}

export function BrandLogo({
  compact = false,
  darkText,
  className,
}: BrandLogoProps) {
  const { isDarkTheme } = useAcademyTheme();
  const useDarkText = darkText !== undefined ? darkText : !isDarkTheme;

  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 group", className)}
      aria-label="Buraq Academy Home"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] ring-1 ring-[#D4A017]/50 shadow-xs">
        <svg
          viewBox="0 0 48 48"
          className="h-7 w-7"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 27 L24 10 L38 27 L32 27 L24 17.5 L16 27 Z"
            fill="#EAB308"
          />
          <path
            d="M15 31 L24 21 L33 31 L29 31 L24 25.5 L19 31 Z"
            fill="#DBEAFE"
            fillOpacity="0.9"
          />
          <path
            d="M9 34 C14 32 19 33 24 36 C29 33 34 32 39 34 L39 39 C34 37 29 38 24 41 C19 38 14 37 9 39 Z"
            fill="#FFFFFF"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            "font-bold tracking-tight text-base sm:text-lg",
            useDarkText ? "text-[#0B1F3A]" : "text-white"
          )}
        >
          {compact ? "Buraq" : "Buraq Academy"}
        </span>
        {!compact && (
          <span
            className={cn(
              "text-[10px] font-semibold uppercase tracking-[0.14em]",
              useDarkText ? "text-[#1D4ED8]" : "text-[#FDE047]"
            )}
          >
            ETEA CBT Prep
          </span>
        )}
      </span>
    </Link>
  );
}
