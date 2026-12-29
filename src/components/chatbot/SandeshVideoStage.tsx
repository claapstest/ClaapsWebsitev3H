"use client";

import { useEffect, useRef } from "react";

interface SandeshVideoStageProps {
  voiceStatus: "ready" | "listening" | "speaking" | "muted";
  speechPulseRef: React.MutableRefObject<number>;
  prefersReducedMotion: boolean;
}

/**
 * Renders the Indian presenter portrait on an HTML5 canvas with
 * pixel-aligned, feathered mouth-moving lip-sync and natural upper-eyelid
 * sampled eye blinks (respecting prefers-reduced-motion).
 */
export function SandeshVideoStage({
  voiceStatus,
  speechPulseRef,
  prefersReducedMotion,
}: SandeshVideoStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const jawCanvasRef = useRef<HTMLCanvasElement | null>(null);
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

    if (!jawCanvasRef.current) {
      jawCanvasRef.current = document.createElement("canvas");
    }
    const jawCanvas = jawCanvasRef.current;
    const jawCtx = jawCanvas.getContext("2d");

    let rafId = 0;
    let currentOpen = 0;
    let nextBlinkAt = performance.now() + 2400;
    let blinkProgress = 0;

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

        // Subtle head/breathing micro-motion
        let breathScale = 1;
        let swayX = 0;
        let swayY = 0;
        if (!prefersReducedMotion) {
          if (isSpeaking) {
            breathScale = 1.016 + Math.sin(now * 0.0055) * 0.005;
            swayX = Math.sin(now * 0.0028) * (cw * 0.0022);
            swayY = Math.cos(now * 0.0042) * (ch * 0.0025);
          } else if (isListening) {
            breathScale = 1.02;
            swayY = Math.sin(now * 0.002) * (ch * 0.0012);
          } else {
            breathScale = 1.004 + Math.sin(now * 0.0016) * 0.0025;
          }
        }

        ctx.save();
        ctx.translate(cw / 2 + swayX, ch * 0.35 + swayY);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-cw / 2, -ch * 0.35);

        // 1. Base presenter portrait
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        if (!prefersReducedMotion) {
          // 2. Pixel-aligned lip-sync at exact lip seam (x=0.498, y=0.497)
          speechPulseRef.current *= 0.87;
          const syllableWave =
            0.5 +
            0.5 * Math.sin(now * 0.022) * Math.cos(now * 0.009 + 0.7);
          const targetOpen = isSpeaking
            ? Math.min(
                1,
                Math.max(0.16, syllableWave * 0.7 + speechPulseRef.current * 0.55)
              )
            : 0;
          currentOpen += (targetOpen - currentOpen) * 0.34;

          if (currentOpen > 0.02) {
            const mx = offsetX + drawW * 0.498;
            const my = offsetY + drawH * 0.497;
            const mouthHalfW = drawW * 0.036;
            const jawDrop = currentOpen * drawH * 0.015;
            const gapCy = my + jawDrop * 0.55;
            const gapRy = Math.max(1.2, jawDrop * 0.78);

            // Soft feathered mouth cavity gradient (zero hard edges)
            ctx.save();
            ctx.translate(mx, gapCy);
            ctx.scale(1, gapRy / mouthHalfW);
            const mouthGrad = ctx.createRadialGradient(
              0,
              0,
              mouthHalfW * 0.15,
              0,
              0,
              mouthHalfW
            );
            mouthGrad.addColorStop(
              0,
              `rgba(36, 12, 14, ${Math.min(0.88, currentOpen * 0.92)})`
            );
            mouthGrad.addColorStop(
              0.65,
              `rgba(68, 28, 28, ${Math.min(0.55, currentOpen * 0.6)})`
            );
            mouthGrad.addColorStop(1, "rgba(68, 28, 28, 0)");
            ctx.fillStyle = mouthGrad;
            ctx.beginPath();
            ctx.arc(0, 0, mouthHalfW, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Subtle feathered upper-teeth highlight when mouth opens
            if (currentOpen > 0.32) {
              const teethAlpha = Math.min(0.65, (currentOpen - 0.32) * 0.95);
              const teethW = mouthHalfW * 0.62;
              const teethH = Math.max(1, jawDrop * 0.36);
              ctx.save();
              ctx.translate(mx, my + jawDrop * 0.3);
              ctx.scale(1, teethH / teethW);
              const teethGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, teethW);
              teethGrad.addColorStop(0, `rgba(240, 228, 220, ${teethAlpha})`);
              teethGrad.addColorStop(0.7, `rgba(232, 214, 204, ${teethAlpha * 0.4})`);
              teethGrad.addColorStop(1, "rgba(232, 214, 204, 0)");
              ctx.fillStyle = teethGrad;
              ctx.beginPath();
              ctx.arc(0, 0, teethW, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Feathered lower-lip & chin displacement via offscreen mask
            if (jawCtx) {
              const jawW = Math.max(4, Math.round(mouthHalfW * 2.4));
              const jawH = Math.max(4, Math.round(drawH * 0.085));
              if (jawCanvas.width !== jawW || jawCanvas.height !== jawH) {
                jawCanvas.width = jawW;
                jawCanvas.height = jawH;
              }

              const srcX = (0.498 - (jawW / 2) / drawW) * img.naturalWidth;
              const srcY = 0.498 * img.naturalHeight;
              const srcW = (jawW / drawW) * img.naturalWidth;
              const srcH = (jawH / drawH) * img.naturalHeight;

              jawCtx.clearRect(0, 0, jawW, jawH);
              jawCtx.globalCompositeOperation = "source-over";
              jawCtx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, jawW, jawH);

              // Feather edges so lower lip & chin blend seamlessly
              jawCtx.globalCompositeOperation = "destination-in";
              jawCtx.save();
              jawCtx.translate(jawW / 2, jawH * 0.48);
              jawCtx.scale(1, (jawH * 0.52) / (jawW * 0.5));
              const maskGrad = jawCtx.createRadialGradient(
                0,
                0,
                jawW * 0.22,
                0,
                0,
                jawW * 0.5
              );
              maskGrad.addColorStop(0, "rgba(0,0,0,1)");
              maskGrad.addColorStop(0.75, "rgba(0,0,0,0.75)");
              maskGrad.addColorStop(1, "rgba(0,0,0,0)");
              jawCtx.fillStyle = maskGrad;
              jawCtx.beginPath();
              jawCtx.arc(0, 0, jawW * 0.5, 0, Math.PI * 2);
              jawCtx.fill();
              jawCtx.restore();

              ctx.drawImage(jawCanvas, mx - jawW / 2, my + jawDrop);
            }
          }

          // 3. Natural periodic eye blinks sampled from upper eyelids (y=0.346)
          if (now >= nextBlinkAt && blinkProgress === 0) {
            blinkProgress = 0.01;
          }
          if (blinkProgress > 0) {
            blinkProgress += 0.18;
            const lidAmount =
              blinkProgress <= 1
                ? blinkProgress
                : Math.max(0, 2 - blinkProgress);

            if (lidAmount > 0.05) {
              const eyes = [
                { nx: 0.456, ny: 0.346 },
                { nx: 0.542, ny: 0.346 },
              ];
              const eyeW = drawW * 0.036;
              const eyeH = drawH * 0.024 * lidAmount;

              for (const eye of eyes) {
                const ex = offsetX + drawW * eye.nx;
                const ey = offsetY + drawH * eye.ny;
                // Sample actual upper eyelid skin just above the eye
                const lidSrcX = (eye.nx - 0.018) * img.naturalWidth;
                const lidSrcY = (eye.ny - 0.016) * img.naturalHeight;
                const lidSrcW = 0.036 * img.naturalWidth;
                const lidSrcH = 0.012 * img.naturalHeight;

                ctx.save();
                ctx.globalAlpha = Math.min(0.95, lidAmount * 1.1);
                ctx.beginPath();
                ctx.ellipse(ex, ey, eyeW * 0.5, eyeH * 0.55, 0, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(
                  img,
                  lidSrcX,
                  lidSrcY,
                  lidSrcW,
                  lidSrcH,
                  ex - eyeW * 0.5,
                  ey - eyeH * 0.55,
                  eyeW,
                  eyeH * 1.1
                );

                // Subtle lash line at bottom of closed lid
                if (lidAmount > 0.55) {
                  ctx.strokeStyle = `rgba(32, 22, 18, ${(lidAmount - 0.55) * 0.9})`;
                  ctx.lineWidth = Math.max(1, drawH * 0.0025);
                  ctx.beginPath();
                  ctx.moveTo(ex - eyeW * 0.38, ey + eyeH * 0.15);
                  ctx.quadraticCurveTo(
                    ex,
                    ey + eyeH * 0.38,
                    ex + eyeW * 0.38,
                    ey + eyeH * 0.15
                  );
                  ctx.stroke();
                }
                ctx.restore();
              }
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
      className="block h-full w-full"
    />
  );
}
