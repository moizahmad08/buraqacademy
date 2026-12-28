import { cn } from "@/lib/utils";

interface ShinyTextProps {
  text: string;
  className?: string;
}

/**
 * ReactBits-inspired ShinyText: subtle metallic light sweep across text.
 */
export function ShinyText({ text, className }: ShinyTextProps) {
  return (
    <span
      className={cn(
        "shiny-text bg-clip-text text-transparent",
        className
      )}
    >
      {text}
    </span>
  );
}
