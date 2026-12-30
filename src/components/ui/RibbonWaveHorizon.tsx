"use client";

import { useEffect, useRef } from "react";

/**
 * Subtle, non-interactive silky ribbon wave horizon animation (Option S)
 * blended along the bottom edge of deep-navy hero sections.
 * Respects prefers-reduced-motion by rendering a single static frame.
 */
export function RibbonWaveHorizon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);

      const t = prefersReduced ? 0 : now * 0.001;
      const strands = 14;
      const step = Math.max(6, Math.round(w / 140));

      for (let i = 0; i < strands; i++) {
        const f = i / (strands - 1);
        ctx.beginPath();

        for (let x = 0; x <= w; x += step) {
          const xn = x / w;
          const y =
            h * (0.58 + f * 0.36) +
            Math.sin(xn * Math.PI * 2.8 + t * 0.85 + f * 2.2) * h * 0.095 +
            Math.cos(xn * Math.PI * 1.4 - t * 0.45 + f * 1.1) * h * 0.025;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const isCrimson = i % 5 === 0;
        ctx.strokeStyle = isCrimson
          ? `rgba(230, 46, 45, ${0.32 + (1 - f) * 0.16})`
          : `rgba(219, 234, 254, ${0.11 + (1 - f) * 0.18})`;
        ctx.lineWidth = (isCrimson ? 1.1 : 0.85) * dpr;
        ctx.stroke();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    const handleResize = () => {
      if (prefersReduced) draw(0);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    />
  );
}
