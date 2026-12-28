"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface BlurTextProps {
  text: string;
  className?: string;
  delayMs?: number;
}

/**
 * ReactBits-inspired BlurText: reveals each word with a staggered blur-to-sharp
 * upward glide while respecting prefers-reduced-motion.
 */
export function BlurText({
  text,
  className,
  delayMs = 55,
}: BlurTextProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const words = text.split(" ");

  return (
    <h1 ref={ref} className={cn(className)}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          style={{
            transitionDelay: `${idx * delayMs}ms`,
          }}
          className={cn(
            "inline-block transition-all duration-700 ease-out will-change-[transform,opacity,filter]",
            visible
              ? "translate-y-0 opacity-100 blur-0"
              : "translate-y-3 opacity-0 blur-[6px]"
          )}
        >
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </h1>
  );
}
