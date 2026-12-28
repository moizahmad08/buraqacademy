"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface RotatingTextProps {
  words: string[];
  intervalMs?: number;
  className?: string;
}

/**
 * ReactBits-inspired RotatingText: cycles high-impact keywords with a crisp blur-flip animation.
 */
export function RotatingText({
  words,
  intervalMs = 2800,
  className,
}: RotatingTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [words.length, intervalMs]);

  return (
    <span
      key={words[index]}
      className={cn(
        "word-flip-in inline-block rounded-xl bg-gradient-to-r from-[#F5B700] via-[#FDE047] to-[#F59E0B] bg-clip-text text-transparent",
        className
      )}
    >
      {words[index]}
    </span>
  );
}
