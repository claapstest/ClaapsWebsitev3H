"use client";

import { useEffect, useRef } from "react";

interface SandeshVideoStageProps {
  voiceStatus: "ready" | "listening" | "speaking" | "muted";
  speechPulseRef: React.MutableRefObject<number>;
  prefersReducedMotion: boolean;
}

/**
 * Renders the non-copyrighted Indian presenter portrait on an HTML5 canvas
 * with real-time mouth movement synced to speech output, natural eye blinks,
 * and subtle breathing motion (respecting prefers-reduced-motion).
 */
export function SandeshVideoStage({
  voiceStatus,
  speechPulseRef,
  prefersReducedMotion,
}: SandeshVideoStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const statusRef = useRef(voiceStatus);
  statusRef.current = voiceStatus;

  useEffect(() => {
    const img = new Image();
    img.src = "/images/sandesh-presenter.jpg";
    img.onload = () => {
      imgRef.current = img;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let currentOpen = 0;
    let nextBlinkAt = performance.now() + 2600;
    let blinkProgress = 0; // 0 = open, >0 = blinking

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const img = imgRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        const cw = canvas.width;
        const ch = canvas.height;

        // Cover-fit centered horizontally, top-aligned vertically
        const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const offsetX = (cw - drawW) / 2;
        const offsetY = 0;

        ctx.clearRect(0, 0, cw, ch);

        const isSpeaking = statusRef.current === "speaking";
        const isListening = statusRef.current === "listening";

        // Subtle head/breathing micro-motion when not reduced-motion
        let breathScale = 1;
        let swayX = 0;
        let swayY = 0;
        if (!prefersReducedMotion) {
          if (isSpeaking) {
            breathScale = 1.018 + Math.sin(now * 0.0055) * 0.006;
            swayX = Math.sin(now * 0.0028) * (cw * 0.0025);
            swayY = Math.cos(now * 0.0042) * (ch * 0.003);
          } else if (isListening) {
            breathScale = 1.022;
            swayY = Math.sin(now * 0.002) * (ch * 0.0015);
          } else {
            breathScale = 1.004 + Math.sin(now * 0.0016) * 0.003;
          }
        }

        ctx.save();
        ctx.translate(cw / 2 + swayX, ch * 0.36 + swayY);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-cw / 2, -ch * 0.36);

        // 1. Base presenter portrait
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        // 2. Mouth-moving lip-sync animation when speaking
        if (!prefersReducedMotion) {
          // Decay speech boundary pulse and blend with natural syllable cadence
          speechPulseRef.current *= 0.88;
          const syllableWave =
            0.5 +
            0.5 * Math.sin(now * 0.022) * Math.cos(now * 0.009 + 0.7);
          const targetOpen = isSpeaking
            ? Math.min(1, Math.max(0.18, syllableWave * 0.72 + speechPulseRef.current * 0.55))
            : 0;
          currentOpen += (targetOpen - currentOpen) * 0.32;

          if (currentOpen > 0.02) {
            // Mouth coordinates tuned for centered Indian presenter portrait
            const mx = offsetX + drawW * 0.5;
            const my = offsetY + drawH * 0.517;
            const mouthHalfW = drawW * 0.038;
            const jawDrop = currentOpen * drawH * 0.022;

            // Draw dark interior mouth cavity
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              mx,
              my + jawDrop * 0.42,
              mouthHalfW * 0.82,
              Math.max(1, jawDrop * 0.58),
              0,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = `rgba(38, 14, 16, ${Math.min(0.92, currentOpen * 0.95)})`;
            ctx.fill();

            // Subtle upper teeth edge when mouth opens wider
            if (currentOpen > 0.32) {
              ctx.beginPath();
              ctx.ellipse(
                mx,
                my + jawDrop * 0.16,
                mouthHalfW * 0.58,
                Math.max(0.8, jawDrop * 0.2),
                0,
                0,
                Math.PI
              );
              ctx.fillStyle = `rgba(242, 232, 224, ${Math.min(0.75, (currentOpen - 0.32) * 1.1)})`;
              ctx.fill();
            }
            ctx.restore();

            // Displace lower lip & chin downward smoothly using feathered clip
            const jawW = mouthHalfW * 2.5;
            const jawH = drawH * 0.11;
            const srcX = (0.5 - (jawW / 2) / drawW) * img.naturalWidth;
            const srcY = 0.517 * img.naturalHeight;
            const srcW = (jawW / drawW) * img.naturalWidth;
            const srcH = (jawH / drawH) * img.naturalHeight;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              mx,
              my + jawDrop + jawH * 0.42,
              jawW * 0.5,
              jawH * 0.55,
              0,
              0,
              Math.PI * 2
            );
            ctx.clip();
            ctx.drawImage(
              img,
              srcX,
              srcY,
              srcW,
              srcH,
              mx - jawW / 2,
              my + jawDrop,
              jawW,
              jawH
            );
            ctx.restore();
          }

          // 3. Natural periodic eye blinks
          if (now >= nextBlinkAt && blinkProgress === 0) {
            blinkProgress = 0.01;
          }
          if (blinkProgress > 0) {
            blinkProgress += 0.16;
            const lidAmount =
              blinkProgress <= 1
                ? blinkProgress
                : Math.max(0, 2 - blinkProgress);

            if (lidAmount > 0.05) {
              const eyeY = offsetY + drawH * 0.365;
              const eyeRx = drawW * 0.022;
              const eyeRy = drawH * 0.014 * lidAmount;
              const leftEyeX = offsetX + drawW * 0.445;
              const rightEyeX = offsetX + drawW * 0.555;

              ctx.fillStyle = `rgba(178, 128, 96, ${0.82 * lidAmount})`;
              ctx.beginPath();
              ctx.ellipse(leftEyeX, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.ellipse(rightEyeX, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
              ctx.fill();
            }

            if (blinkProgress >= 2) {
              blinkProgress = 0;
              nextBlinkAt = now + 3200 + Math.random() * 2600;
            }
          }
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, speechPulseRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Sandesh, CLAAPS AI Video Assistant"
      className="h-full w-full block"
    />
  );
}
