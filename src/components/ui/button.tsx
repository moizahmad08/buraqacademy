import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:pointer-events-none disabled:opacity-50 min-h-11 px-4 py-2.5 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#0B1F3A] text-white hover:bg-[#132E52] shadow-sm",
        gold:
          "bg-[#D4A017] text-[#071529] hover:bg-[#E5B223] shadow-sm font-bold",
        secondary:
          "bg-[#DBEAFE] text-[#1E3A8A] hover:bg-[#BFDBFE]",
        outline:
          "border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9]",
        outlineLight:
          "border border-white/30 bg-white/10 text-white hover:bg-white/20",
        ghost:
          "text-[#0F172A] hover:bg-[#F1F5F9]",
        destructive:
          "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
      },
      size: {
        default: "min-h-11 px-5 py-2.5 text-sm",
        sm: "min-h-9 px-3.5 py-2 text-xs",
        lg: "min-h-12 px-6 py-3 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
