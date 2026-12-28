"use client";

import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  angle: number;
  speed: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

/**
 * ReactBits-inspired Animated Cursor + ClickSpark:
 * - Smooth 60fps interpolated trailing glow ring (adapts to the active theme)
 * - Expands softly over interactive elements (links, buttons, cards)
 * - Emits crisp radial click sparks on mouse down
 * - Automatically disabled on touch devices, reduced-motion, and active CBT exams
 */
export function AnimatedCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!isFinePointer || prefersReduced) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ring || !dot || !canvas || !ctx) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let hovered = false;
    let pressed = false;
    let animId = 0;
    const sparks: Spark[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      ctx.setTransform(
        window.devicePixelRatio,
        0,
        0,
        window.devicePixelRatio,
        0,
        0
      );
    }
    resize();

    function getThemeColors(): [string, string] {
      const styles = getComputedStyle(document.documentElement);
      const gold = styles.getPropertyValue("--theme-gold").trim() || "#F5B700";
      const accent =
        styles.getPropertyValue("--theme-accent").trim() || "#1D4ED8";
      return [gold, accent];
    }

    function onMove(e: MouseEvent) {
      mouseX = e.clientX;
      mouseY = e.clientY;

      const target = e.target as HTMLElement | null;
      const inExam = Boolean(target?.closest(".exam-protected"));
      visible = !inExam;

      hovered = Boolean(
        target?.closest(
          'a, button, input, select, textarea, label, [role="button"], [role="radio"]'
        )
      );
    }

    function onLeave() {
      visible = false;
    }

    function onDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest(".exam-protected")) return;

      pressed = true;
      const [gold, accent] = getThemeColors();
      const count = 10;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          angle,
          speed: 2.2 + Math.random() * 2.6,
          life: 0,
          maxLife: 20 + Math.random() * 12,
          size: 2.2 + Math.random() * 1.8,
          color: i % 2 === 0 ? gold : accent,
        });
      }
    }

    function onUp() {
      pressed = false;
    }

    function tick() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

      if (ring && dot) {
        const opacity = visible ? "1" : "0";
        dot.style.opacity = opacity;
        ring.style.opacity = opacity;

        dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${
          pressed ? 0.7 : 1
        })`;

        const scale = pressed ? 0.85 : hovered ? 1.55 : 1;
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }

      if (ctx && canvas) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]!;
          s.life += 1;
          if (s.life >= s.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          const progress = s.life / s.maxLife;
          const dist = s.speed * s.life;
          const x = s.x + Math.cos(s.angle) * dist;
          const y = s.y + Math.sin(s.angle) * dist;
          const alpha = 1 - progress;

          ctx.beginPath();
          ctx.arc(x, y, s.size * (1 - progress * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(tick);
    }

    animId = requestAnimationFrame(tick);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998]"
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-9 w-9 rounded-full border-2 opacity-0 transition-[opacity,border-color] duration-200 will-change-transform"
        style={{
          borderColor: "var(--theme-gold)",
          boxShadow: "0 0 18px var(--theme-glow-2)",
        }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-2 w-2 rounded-full opacity-0 transition-opacity duration-150 will-change-transform"
        style={{
          backgroundColor: "var(--theme-accent)",
        }}
      />
    </>
  );
}
