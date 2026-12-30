"use client";

import { useEffect, useRef } from "react";

export type SandeshExpressionKey =
  | "idle"
  | "smile"
  | "blink"
  | "speak1"
  | "speak2"
  | "speak3"
  | "speak4"
  | "speak5";

const FRAME_URLS: Record<SandeshExpressionKey, string> = {
  idle: "/images/agent-portrait.jpg",
  smile: "/images/agent-smile-warm.jpg",
  blink: "/images/agent-blink.jpg",
  speak1: "/images/agent-speaking-1.jpg",
  speak2: "/images/agent-speaking-2.jpg",
  speak3: "/images/agent-speaking-3.jpg",
  speak4: "/images/agent-speaking-4.jpg",
  speak5: "/images/agent-speaking-5.jpg",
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
 * 60fps double-buffered canvas cross-fader across 8 pixel-locked
 * photorealistic expression frames with organic variable syllable timing
 * and natural Perlin-like head drift (no robotic loop, no white flashes).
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

  // Reliably preload & decode all 8 frames (attach onload before setting src)
  useEffect(() => {
    let cancelled = false;
    const keys: SandeshExpressionKey[] = hasBlinkFrame
      ? [
          "idle",
          "smile",
          "blink",
          "speak1",
          "speak2",
          "speak3",
          "speak4",
          "speak5",
        ]
      : [
          "idle",
          "smile",
          "speak1",
          "speak2",
          "speak3",
          "speak4",
          "speak5",
        ];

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

      img.onload = markReady;
      img.src = key === "idle" ? portraitSrc : FRAME_URLS[key];

      if (img.complete && img.naturalWidth > 0) {
        markReady();
      }
      if (typeof img.decode === "function") {
        img.decode().then(markReady).catch(() => {
          // onload handles completion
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
    let prevKey: SandeshExpressionKey = "idle";
    let transitionStart = 0;
    let transitionDuration = 120;
    let inTransition = false;

    const speakPool: SandeshExpressionKey[] = [
      "speak1",
      "speak2",
      "speak3",
      "speak4",
      "speak5",
    ];
    let syllablesSinceBeat = 0;
    let nextBlinkAt = performance.now() + 2600 + Math.random() * 1900;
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
          prevKey = currentKey;
          currentKey = targetKey;
        }
      }
      targetKey = next;
      transitionStart = now;
      transitionDuration = Math.max(55, durationMs);
      inTransition = true;
    };

    const pickNextSpeakFrame = (): {
      key: SandeshExpressionKey;
      durationMs: number;
    } => {
      const queued = queuedPhonemeRef.current;
      queuedPhonemeRef.current = null;

      // Occasional natural lip closure / micro-smile beat every 4-7 syllables
      syllablesSinceBeat += 1;
      if (syllablesSinceBeat >= 4 + Math.floor(Math.random() * 3)) {
        syllablesSinceBeat = 0;
        const beatKey: SandeshExpressionKey =
          Math.random() < 0.55 ? "idle" : "smile";
        if (imagesRef.current[beatKey]) {
          return { key: beatKey, durationMs: 120 + Math.random() * 75 };
        }
      }

      if (queued && imagesRef.current[queued] && queued !== currentKey) {
        return { key: queued, durationMs: 105 + Math.random() * 65 };
      }

      // Organic non-repeating random choice avoiding last 2 frames
      const candidates = speakPool.filter(
        (k) => imagesRef.current[k] && k !== currentKey && k !== prevKey
      );
      const fallbackPool = speakPool.filter(
        (k) => imagesRef.current[k] && k !== currentKey
      );
      const list = candidates.length > 0 ? candidates : fallbackPool;
      const chosen =
        list.length > 0
          ? list[Math.floor(Math.random() * list.length)]
          : currentKey;

      const isOpen = chosen === "speak2" || chosen === "speak5";
      const isRounded = chosen === "speak3";
      const durationMs = isOpen
        ? 145 + Math.random() * 65
        : isRounded
          ? 125 + Math.random() * 55
          : 98 + Math.random() * 52;

      return { key: chosen, durationMs };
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
        if (speaking && !wasSpeaking) {
          blinkPhase = "none";
          syllablesSinceBeat = 0;
          const first = pickNextSpeakFrame();
          startTransition(first.key, 95, now);
        } else if (!speaking && wasSpeaking) {
          blinkPhase = "none";
          queuedPhonemeRef.current = null;
          startTransition("smile", 320, now);
          nextIdleShiftAt = now + 3000 + Math.random() * 2000;
        }
        wasSpeaking = speaking;

        if (speaking) {
          // Organic conversational expression flow + natural mid-speech blinks
          if (
            canBlink &&
            blinkPhase === "none" &&
            now >= nextBlinkAt &&
            !inTransition
          ) {
            blinkPhase = "closing";
            blinkUntil = now + 80;
            startTransition("blink", 72, now);
          } else if (blinkPhase === "closing" && now >= blinkUntil) {
            blinkPhase = "opening";
            blinkUntil = now + 100;
            startTransition("speak4", 90, now);
          } else if (blinkPhase === "opening" && now >= blinkUntil) {
            blinkPhase = "none";
            nextBlinkAt = now + 3400 + Math.random() * 2200;
          } else if (blinkPhase === "none" && !inTransition) {
            const next = pickNextSpeakFrame();
            startTransition(next.key, next.durationMs, now);
          }
        } else {
          // Calm warm smile when paused + subtle blinks
          if (
            canBlink &&
            blinkPhase === "none" &&
            now >= nextBlinkAt &&
            !inTransition
          ) {
            blinkPhase = "closing";
            blinkUntil = now + 90;
            startTransition("blink", 80, now);
          } else if (blinkPhase === "closing" && now >= blinkUntil) {
            blinkPhase = "opening";
            blinkUntil = now + 115;
            startTransition(
              listening || restingSmile ? "smile" : "idle",
              105,
              now
            );
          } else if (blinkPhase === "opening" && now >= blinkUntil) {
            blinkPhase = "none";
            nextBlinkAt = now + 3200 + Math.random() * 2400;
          } else if (blinkPhase === "none" && !inTransition) {
            if (listening && currentKey !== "smile") {
              startTransition("smile", 340, now);
            } else if (!listening && now >= nextIdleShiftAt) {
              restingSmile = !restingSmile;
              startTransition(restingSmile ? "smile" : "idle", 700, now);
              nextIdleShiftAt = now + 3600 + Math.random() * 2200;
            }
          }
        }
      }

      if (fallbackImg) {
        const baseImg = imgs[currentKey] || fallbackImg;
        const nextImg = imgs[targetKey] || baseImg;

        // Multi-frequency organic micro-drift (avoids mechanical bobbing)
        let scale = 1;
        let shiftX = 0;
        let shiftY = 0;
        let tilt = 0;

        if (!prefersReducedMotion) {
          const s = now * 0.001;
          if (speaking) {
            scale =
              1.008 +
              Math.sin(s * 1.35) * 0.003 +
              Math.sin(s * 2.9 + 1.2) * 0.0015;
            shiftX =
              Math.sin(s * 0.92) * cw * 0.0022 +
              Math.sin(s * 2.13 + 0.7) * cw * 0.0009;
            shiftY =
              Math.sin(s * 1.68 + 0.4) * ch * 0.002 +
              Math.cos(s * 2.75) * ch * 0.0009;
            tilt =
              Math.sin(s * 0.74) * 0.0042 +
              Math.sin(s * 1.91 + 2.0) * 0.0018;
          } else if (listening) {
            scale = 1.01 + Math.sin(s * 0.95) * 0.0025;
            shiftY = Math.sin(s * 1.15) * ch * 0.0014;
            tilt = Math.sin(s * 0.52) * 0.0028;
          } else {
            scale = 1.004 + Math.sin(s * 0.78) * 0.0022;
            shiftY = Math.sin(s * 0.78) * ch * 0.001;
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
            prevKey = currentKey;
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
