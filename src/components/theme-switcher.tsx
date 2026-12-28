"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { useAcademyTheme, type AcademyTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

export const ACADEMY_THEMES: {
  key: AcademyTheme;
  label: string;
  desc: string;
  swatch: string;
}[] = [
  {
    key: "royal",
    label: "Royal Navy",
    desc: "Midnight navy & warm gold",
    swatch: "from-[#0B1F3A] via-[#1D4ED8] to-[#F5B700]",
  },
  {
    key: "emerald",
    label: "Emerald Scholar",
    desc: "Forest emerald & antique gold",
    swatch: "from-[#031A14] via-[#0D9488] to-[#EAB308]",
  },
  {
    key: "crimson",
    label: "Oxford Crimson",
    desc: "Burgundy & warm amber",
    swatch: "from-[#1C0710] via-[#BE123C] to-[#F59E0B]",
  },
  {
    key: "midnight",
    label: "Obsidian Dark",
    desc: "Full sleek dark & cyan glow",
    swatch: "from-[#040711] via-[#1E3A8A] to-[#38BDF8]",
  },
  {
    key: "aurora",
    label: "Aurora Violet",
    desc: "Cosmic violet & neon mint",
    swatch: "from-[#090418] via-[#7C3AED] to-[#2DD4BF]",
  },
];

interface ThemeSwitcherProps {
  compact?: boolean;
  onDarkBg?: boolean;
}

export function ThemeSwitcher({
  compact = false,
  onDarkBg = false,
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { theme, setTheme } = useAcademyTheme();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const current =
    ACADEMY_THEMES.find((t) => t.key === theme) ?? ACADEMY_THEMES[0]!;

  return (
    <div className="relative z-40" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select visual theme"
        className="inline-flex h-10 items-center gap-2 rounded-full border px-3 text-xs font-bold transition-all cursor-pointer hover:shadow-sm"
        style={
          onDarkBg
            ? {
                backgroundColor: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#FFFFFF",
              }
            : {
                backgroundColor: "var(--theme-card-subtle)",
                borderColor: "var(--theme-card-border)",
                color: "var(--theme-ink-primary)",
              }
        }
      >
        <span
          className={cn(
            "h-3.5 w-3.5 rounded-full bg-gradient-to-tr",
            current.swatch
          )}
        />
        {!compact && <span className="hidden sm:inline">{current.label}</span>}
        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-64 rounded-2xl border p-2 shadow-2xl backdrop-blur-xl"
          style={{
            backgroundColor: "var(--theme-card-bg)",
            borderColor: "var(--theme-card-border)",
            color: "var(--theme-ink-primary)",
          }}
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider opacity-70">
            <Palette className="h-3.5 w-3.5" />
            <span>Choose Theme</span>
          </div>
          <div className="mt-1 space-y-1">
            {ACADEMY_THEMES.map((t) => {
              const active = theme === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTheme(t.key);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? "var(--theme-accent-soft)"
                      : "transparent",
                    color: "var(--theme-ink-primary)",
                  }}
                >
                  <span
                    className={cn(
                      "h-6 w-6 shrink-0 rounded-lg bg-gradient-to-tr shadow-xs",
                      t.swatch
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold">{t.label}</p>
                    <p
                      className="truncate text-[10px]"
                      style={{ color: "var(--theme-ink-secondary)" }}
                    >
                      {t.desc}
                    </p>
                  </div>
                  {active && (
                    <Check
                      className="h-4 w-4 shrink-0"
                      style={{ color: "var(--theme-accent)" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
