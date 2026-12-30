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
 * 60fps double-buffered canvas cross-fader for Sandesh's pixel-locked
 * photorealistic expression frames. Always draws an opaque base layer before
 * blending the incoming expression so white flashes never occur.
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
  const imagesRef = useRef<
    Partial<Record<SandeshExpressionKey, HTMLImageElement>>
  >({});
  const stateRef = useRef({ isSpeaking, isListening, hasBlinkFrame });
  const paintOnceRef = useRef<(() => void) | null>(null);
  stateRef.current = { isSpeaking, isListening, hasBlinkFrame };

  // Reliably preload & decode every expression frame (never miss onload)
  useEffect(() => {
    let cancelled = false;
    const keys: SandeshExpressionKey[] = hasBlinkFrame
      ? ["idle", "smile", "blink", "speak1", "speak2", "speak3"]
      : ["idle", "smile", "speak1", "speak2", "speak3"];

    for (const key of keys) {
      const img = new Image();
      const markReady = () => {
        if (cancelled || !img.naturalWidth) return;
        if (imagesRef.current[key] === img) return;
        imagesRef.current[key] = img;
        if (key === "idle" || key === "smile") {
          paintOnceRef.current?.();
        }
      };

      // Attach onload BEFORE assigning src so cached images never slip past
      img.onload = markReady;
      img.src = key === "idle" ? portraitSrc : FRAME_URLS[key];

      if (img.complete && img.naturalWidth > 0) {
        markReady();
      }
      if (typeof img.decode === "function") {
        img.decode().then(markReady).catch(() => {
          // onload handler above will still mark the frame ready
        });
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
    let transitionDuration = 120;
    let inTransition = false;

    // High-contrast conversational syllable sequence (no dead pauses)
    const speakCycle: SandeshExpressionKey[] = [
      "speak2", // open "ah"
      "speak3", // rounded "oh"
      "speak1", // parted smiling
      "speak3", // rounded "oo"
      "speak2", // open "ah"
      "idle", // brief natural lip closure between words
      "speak2", // open
      "speak1", // parted
      "speak3", // rounded
      "smile", // warm beat
    ];

    let speakIndex = 0;
    let nextBlinkAt = performance.now() + 2600 + Math.random() * 1800;
    let blinkPhase: "none" | "closing" | "opening" = "none";
    let blinkUntil = 0;
    let nextIdleShiftAt = performance.now() + 3400;
    let restingSmile = true;
    let wasSpeaking = false;

    const startTransition = (
      next: SandeshExpressionKey,
      durationMs: number,
      now: number
    ) => {
      if (!imagesRef.current[next]) return;
      if (next === targetKey && inTransition) return;
      if (next === currentKey && !inTransition) return;

      if (inTransition) {
        const p = Math.min(1, (now - transitionStart) / transitionDuration);
        if (p >= 0.5) {
          currentKey = targetKey;
        }
      }
      targetKey = next;
      transitionStart = now;
      transitionDuration = Math.max(55, durationMs);
      inTransition = true;
    };

    const pickNextSpeakFrame = (): SandeshExpressionKey => {
      const queued = queuedPhonemeRef.current;
      queuedPhonemeRef.current = null;
      if (queued && imagesRef.current[queued] && queued !== currentKey) {
        return queued;
      }
      for (let tries = 0; tries < speakCycle.length; tries++) {
        const candidate = speakCycle[speakIndex % speakCycle.length];
        speakIndex += 1;
        if (imagesRef.current[candidate] && candidate !== currentKey) {
          return candidate;
        }
      }
      return currentKey;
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
      const {
        isSpeaking: speaking,
        isListening: listening,
        hasBlinkFrame: canBlink,
      } = stateRef.current;

      if (!prefersReducedMotion && fallbackImg) {
        // React immediately on speech start / stop transitions
        if (speaking && !wasSpeaking) {
          blinkPhase = "none";
          startTransition(pickNextSpeakFrame(), 100, now);
        } else if (!speaking && wasSpeaking) {
          blinkPhase = "none";
          queuedPhonemeRef.current = null;
          startTransition("smile", 280, now);
          nextIdleShiftAt = now + 3200 + Math.random() * 1800;
        }
        wasSpeaking = speaking;

        if (speaking) {
          // Continuous silky syllable flow while talking + occasional mid-speech blink
          if (canBlink && blinkPhase === "none" && now >= nextBlinkAt && !inTransition) {
            blinkPhase = "closing";
            blinkUntil = now + 80;
            startTransition("blink", 75, now);
          } else if (blinkPhase === "closing" && now >= blinkUntil) {
            blinkPhase = "opening";
            blinkUntil = now + 95;
            startTransition("speak1", 90, now);
          } else if (blinkPhase === "opening" && now >= blinkUntil) {
            blinkPhase = "none";
            nextBlinkAt = now + 3800 + Math.random() * 2200;
          } else if (blinkPhase === "none" && !inTransition) {
            const next = pickNextSpeakFrame();
            const isBeat = next === "idle" || next === "smile";
            startTransition(next, isBeat ? 115 : 135, now);
          }
        } else {
          // Calm smiling idle with natural eye blinks
          if (canBlink && blinkPhase === "none" && now >= nextBlinkAt && !inTransition) {
            blinkPhase = "closing";
            blinkUntil = now + 90;
            startTransition("blink", 80, now);
          } else if (blinkPhase === "closing" && now >= blinkUntil) {
            blinkPhase = "opening";
            blinkUntil = now + 115;
            startTransition(listening || restingSmile ? "smile" : "idle", 105, now);
          } else if (blinkPhase === "opening" && now >= blinkUntil) {
            blinkPhase = "none";
            nextBlinkAt = now + 3000 + Math.random() * 2200;
          } else if (blinkPhase === "none" && !inTransition) {
            if (listening && currentKey !== "smile") {
              startTransition("smile", 340, now);
            } else if (!listening && now >= nextIdleShiftAt) {
              restingSmile = !restingSmile;
              startTransition(restingSmile ? "smile" : "idle", 650, now);
              nextIdleShiftAt = now + 3600 + Math.random() * 2000;
            }
          }
        }
      }

      if (fallbackImg) {
        const baseImg = imgs[currentKey] || fallbackImg;
        const nextImg = imgs[targetKey] || baseImg;

        // Organic human head & breathing micro-motion at 60fps
        let scale = 1;
        let shiftX = 0;
        let shiftY = 0;
        let tilt = 0;

        if (!prefersReducedMotion) {
          if (speaking) {
            scale = 1.012 + Math.sin(now * 0.0028) * 0.005;
            shiftX = Math.sin(now * 0.0019) * cw * 0.003;
            shiftY = Math.sin(now * 0.0042) * ch * 0.0038;
            tilt = Math.sin(now * 0.0017) * 0.0065;
          } else if (listening) {
            scale = 1.014 + Math.sin(now * 0.0018) * 0.003;
            shiftY = Math.sin(now * 0.0024) * ch * 0.0022;
            tilt = Math.sin(now * 0.0012) * 0.0035;
          } else {
            scale = 1.005 + Math.sin(now * 0.0011) * 0.003;
            shiftY = Math.sin(now * 0.0011) * ch * 0.0015;
          }
        }

        ctx.save();
        ctx.translate(cw / 2 + shiftX, ch * 0.36 + shiftY);
        ctx.rotate(tilt);
        ctx.scale(scale, scale);
        ctx.translate(-cw / 2, -ch * 0.36);

        // Layer 1: always 100% opaque — zero white flash possible
        ctx.globalAlpha = 1;
        drawCover(ctx, baseImg, cw, ch);

        // Layer 2: silky eased alpha dissolve directly over opaque Layer 1
        if (inTransition) {
          const raw = Math.min(
            1,
            Math.max(0, (now - transitionStart) / transitionDuration)
          );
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
