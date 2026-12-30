"use client";

import { useEffect, useRef } from "react";

export type SandeshExpressionKey =
  | "idle"
  | "smile"
  | "blink"
  | "speak1"
  | "speak2"
  | "speak3";

const FRAME_URLS: Record<SandeshExpressionKey, string> = {
  idle: "/images/agent-portrait.jpg",
  smile: "/images/agent-smile-warm.jpg",
  blink: "/images/agent-blink.jpg",
  speak1: "/images/agent-speaking-1.jpg",
  speak2: "/images/agent-speaking-2.jpg",
  speak3: "/images/agent-speaking-3.jpg",
};

interface SandeshAvatarStageProps {
  isSpeaking: boolean;
  isListening: boolean;
  hasBlinkFrame: boolean;
  portraitSrc?: string;
  queuedPhonemeRef: React.MutableRefObject<SandeshExpressionKey | null>;
  prefersReducedMotion: boolean;
  alt: string;
}

function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number
) {
  const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const offsetX = (cw - drawW) / 2;
  ctx.drawImage(img, offsetX, 0, drawW, drawH);
}

/**
 * 60fps GPU-accelerated, double-buffered canvas cross-fader for Sandesh's
 * pixel-locked photorealistic expression frames. Always paints a 100% opaque
 * base frame before blending the incoming frame so white flashes/glitches are
 * mathematically impossible.
 */
export function SandeshAvatarStage({
  isSpeaking,
  isListening,
  hasBlinkFrame,
  portraitSrc = "/images/agent-portrait.jpg",
  queuedPhonemeRef,
  prefersReducedMotion,
  alt,
}: SandeshAvatarStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Partial<Record<SandeshExpressionKey, HTMLImageElement>>>({});
  const stateRef = useRef({ isSpeaking, isListening, hasBlinkFrame });
  const paintOnceRef = useRef<(() => void) | null>(null);
  stateRef.current = { isSpeaking, isListening, hasBlinkFrame };

  // Preload and decode all expression frames into GPU memory once
  useEffect(() => {
    let cancelled = false;
    const keys: SandeshExpressionKey[] = hasBlinkFrame
      ? ["idle", "smile", "blink", "speak1", "speak2", "speak3"]
      : ["idle", "smile", "speak1", "speak2", "speak3"];

    for (const key of keys) {
      const img = new Image();
      img.decoding = "sync";
      img.src = key === "idle" ? portraitSrc : FRAME_URLS[key];
      const markReady = () => {
        if (!cancelled) {
          imagesRef.current[key] = img;
          if (key === "idle" || key === "smile") {
            paintOnceRef.current?.();
          }
        }
      };
      if (typeof img.decode === "function") {
        img.decode().then(markReady).catch(() => {
          img.onload = markReady;
        });
      } else {
        img.onload = markReady;
      }
    }

    return () => {
      cancelled = true;
    };
  }, [hasBlinkFrame, portraitSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;

    // Double-buffer dissolve state
    let currentKey: SandeshExpressionKey = "smile";
    let targetKey: SandeshExpressionKey = "smile";
    let transitionStart = 0;
    let transitionDuration = 160;
    let inTransition = false;

    // Unified single-owner animation timeline (zero competing timers!)
    let nextSpeakChangeAt = performance.now();
    let speakIndex = 0;
    let nextBlinkAt = performance.now() + 2800 + Math.random() * 1800;
    let blinkPhase: "none" | "closing" | "opening" = "none";
    let blinkTimer = 0;
    let nextSmileToggleAt = performance.now() + 3600;
    let restingSmile = true;

    const speakCycle: SandeshExpressionKey[] = [
      "speak1",
      "speak2",
      "speak3",
      "speak1",
      "speak2",
      "speak3",
      "smile",
      "speak1",
      "speak2",
    ];

    const startTransition = (
      next: SandeshExpressionKey,
      durationMs: number,
      now: number
    ) => {
      if (next === targetKey && inTransition) return;
      if (next === currentKey && !inTransition) return;
      // Only start a new dissolve cleanly when the frame exists in memory
      if (!imagesRef.current[next]) return;
      if (inTransition) {
        // Snap base to whichever frame is visually dominant to prevent jumpiness
        const p = Math.min(1, (now - transitionStart) / transitionDuration);
        if (p >= 0.5) {
          currentKey = targetKey;
        }
      }
      targetKey = next;
      transitionStart = now;
      transitionDuration = Math.max(60, durationMs);
      inTransition = true;
    };

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const imgs = imagesRef.current;
      const fallbackImg = imgs.idle || imgs.smile;
      const { isSpeaking: speaking, isListening: listening, hasBlinkFrame: canBlink } =
        stateRef.current;

      // Advance unified expression state machine (never fires overlapping timers)
      if (!prefersReducedMotion) {
        if (speaking) {
          blinkPhase = "none";
          if (!inTransition && now >= nextSpeakChangeAt) {
            const queued = queuedPhonemeRef.current;
            queuedPhonemeRef.current = null;
            const nextKey =
              queued || speakCycle[speakIndex % speakCycle.length];
            speakIndex += 1;
            const fadeMs = nextKey === "smile" ? 170 : 135;
            startTransition(nextKey, fadeMs, now);
            nextSpeakChangeAt = now + (nextKey === "smile" ? 210 : 175 + Math.random() * 55);
          }
        } else {
          queuedPhonemeRef.current = null;
          // Natural periodic blink when paused / listening
          if (canBlink && blinkPhase === "none" && now >= nextBlinkAt && !inTransition) {
            blinkPhase = "closing";
            blinkTimer = now + 90;
            startTransition("blink", 80, now);
          } else if (blinkPhase === "closing" && now >= blinkTimer) {
            blinkPhase = "opening";
            blinkTimer = now + 115;
            startTransition(listening || restingSmile ? "smile" : "idle", 105, now);
          } else if (blinkPhase === "opening" && now >= blinkTimer) {
            blinkPhase = "none";
            nextBlinkAt = now + 3200 + Math.random() * 2400;
          } else if (blinkPhase === "none" && !inTransition) {
            if (listening && currentKey !== "smile") {
              startTransition("smile", 380, now);
            } else if (!listening && now >= nextSmileToggleAt) {
              restingSmile = !restingSmile;
              startTransition(restingSmile ? "smile" : "idle", 700, now);
              nextSmileToggleAt = now + 3800 + Math.random() * 2000;
            }
          }
        }
      }

      // Draw opaque 100%-alpha double-buffered frame
      if (fallbackImg) {
        const baseImg = imgs[currentKey] || fallbackImg;
        const nextImg = imgs[targetKey] || baseImg;

        const breath = prefersReducedMotion
          ? 1
          : 1.003 + Math.sin(now * 0.0011) * (speaking ? 0.006 : 0.003);

        ctx.save();
        ctx.translate(cw / 2, ch * 0.35);
        ctx.scale(breath, breath);
        ctx.translate(-cw / 2, -ch * 0.35);

        // Layer 1: always 100% opaque — zero white flash possible
        ctx.globalAlpha = 1;
        drawCover(ctx, baseImg, cw, ch);

        // Layer 2: silky eased alpha dissolve directly over opaque Layer 1
        if (inTransition) {
          const raw = Math.min(1, Math.max(0, (now - transitionStart) / transitionDuration));
          const eased = easeInOutSine(raw);
          ctx.globalAlpha = eased;
          drawCover(ctx, nextImg, cw, ch);
          ctx.globalAlpha = 1;
          if (raw >= 1) {
            currentKey = targetKey;
            inTransition = false;
          }
        }

        ctx.restore();
      } else {
        // Dark neutral backing before first frame decodes (never bright white)
        ctx.fillStyle = "#1E1B24";
        ctx.fillRect(0, 0, cw, ch);
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    paintOnceRef.current = () => render(performance.now());
    rafId = window.requestAnimationFrame(render);
    return () => {
      paintOnceRef.current = null;
      window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, queuedPhonemeRef]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={alt}
      className="block h-full w-full"
    />
  );
}
