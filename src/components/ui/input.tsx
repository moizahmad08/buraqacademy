import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, style, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        style={{
          backgroundColor: "var(--theme-card-bg)",
          borderColor: "var(--theme-card-border)",
          color: "var(--theme-ink-primary)",
          ...style,
        }}
        className={cn(
          "flex min-h-11 w-full rounded-lg border px-3.5 py-2.5 text-sm placeholder:text-[#94A3B8] transition-colors focus-visible:border-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#1D4ED8]/30 disabled:cursor-not-allowed disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
