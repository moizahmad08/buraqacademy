import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide",
  {
    variants: {
      variant: {
        navy: "bg-[#0B1F3A] text-white",
        blue: "bg-[#DBEAFE] text-[#1E3A8A]",
        gold: "bg-[#FEFCE8] text-[#854D0E] border border-[#FDE047]",
        success: "bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]",
        warning: "bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]",
        danger: "bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]",
        neutral: "bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
