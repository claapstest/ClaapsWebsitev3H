"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  ShieldAlert,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { matchChatbotReply } from "@/content/chatbotFaq";
import { redactPii } from "@/lib/redactPii";

interface ChatbotWidgetProps {
  hasAvatarVideo?: boolean;
}

type VoiceStatus = "ready" | "listening" | "speaking" | "muted";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const WAVE_BAR_HEIGHTS = [35, 65, 95, 55, 100, 72, 48, 86, 40];

function SandeshMonogram({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dim =
    size === "sm"
      ? "h-9 w-9"
      : size === "lg"
        ? "h-16 w-16"
        : "h-10 w-10";
  const fontSize = size === "lg" ? 19 : 16;

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#2B228F] via-[#1B1464] to-[#E62E2D] shadow-sm ring-1 ring-white/25`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        className="h-full w-full select-none"
        fill="none"
        aria-hidden="true"
      >
        <text
          x="18"
          y="18.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#FFFFFF"
          fontSize={fontSize}
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
        >
          S
        </text>
      </svg>
    </span>
  );
}

function SandeshAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const outerDim = size === "sm" ? "h-9 w-9" : "h-10 w-10";

  return (
    <span className={`relative inline-flex ${outerDim} shrink-0`} aria-hidden="true">
      <SandeshMonogram size={size} />
      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0D0A3B] bg-emerald-400">
        <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-75 animate-ping motion-reduce:hidden" />
      </span>
    </span>
  );
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function ChatbotWidget({ hasAvatarVideo = false }: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Video stage session state
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [videoFailed, setVideoFailed] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [lastUserTranscript, setLastUserTranscript] = useState<string>("");
  const [lastUserRedacted, setLastUserRedacted] = useState(false);
  const [lastBotTranscript, setLastBotTranscript] = useState<string>(
    "Tap “Start Video Call” to ask me about CLAAPS AI solutions, Voice Agents, RAG search, or demos."
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const voiceActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);

  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  voiceActiveRef.current = voiceSessionActive;
  voiceMutedRef.current = voiceMuted;

  useEffect(() => {
    if (!open) {
      stopAllVoice();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [open]);

  useEffect(() => {
    return () => {
      stopAllVoice();
    };
  }, []);

  function stopAllVoice() {
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    setVoiceMuted(false);
    setVoiceStatus("ready");
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakText(text: string, onComplete?: () => void) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Voice replies (SpeechSynthesis) are not supported in this browser.");
      onComplete?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => onComplete?.();
      utterance.onerror = () => onComplete?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceNotice("Unable to play voice reply in this browser.");
      onComplete?.();
    }
  }

  function beginVoiceListeningTurn() {
    if (!voiceActiveRef.current || voiceMutedRef.current) return;

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(
        "Live SpeechRecognition is not supported in this browser. Try Chrome or Edge."
      );
      setVoiceSessionActive(false);
      setVoiceStatus("ready");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const rawTranscript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        if (!rawTranscript) return;

        const { sanitized, didRedact } = redactPii(rawTranscript);
        setLastUserTranscript(sanitized);
        setLastUserRedacted(didRedact);

        const match = matchChatbotReply(sanitized);
        const replyText = match
          ? match.answer
          : "I couldn’t find an exact match in our local FAQ yet. You can visit our Contact page for a tailored answer.";

        setLastBotTranscript(replyText);

        setVoiceStatus("speaking");
        speakText(replyText, () => {
          if (voiceActiveRef.current && !voiceMutedRef.current) {
            beginVoiceListeningTurn();
          } else if (voiceMutedRef.current) {
            setVoiceStatus("muted");
          } else {
            setVoiceStatus("ready");
          }
        });
      };

      recognition.onerror = () => {
        if (voiceActiveRef.current && !voiceMutedRef.current) {
          setVoiceNotice("Microphone interrupted or denied. Please check mic permissions and try again.");
        }
        setVoiceSessionActive(false);
        setVoiceStatus("ready");
      };

      recognition.onend = () => {
        // Only stay in listening if speaking callback hasn't taken over
      };

      recognitionRef.current = recognition;
      setVoiceStatus("listening");
      recognition.start();
    } catch {
      setVoiceNotice("Unable to start video session in this browser.");
      setVoiceSessionActive(false);
      setVoiceStatus("ready");
    }
  }

  function handleStartVoiceChat() {
    setVoiceNotice(null);
    setVoiceSessionActive(true);
    setVoiceMuted(false);
    voiceActiveRef.current = true;
    voiceMutedRef.current = false;
    beginVoiceListeningTurn();
  }

  function handleToggleMute() {
    if (!voiceSessionActive) return;
    setVoiceMuted((prev) => {
      const next = !prev;
      voiceMutedRef.current = next;
      if (next) {
        try {
          recognitionRef.current?.stop();
        } catch {
          // ignore
        }
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        setVoiceStatus("muted");
      } else {
        beginVoiceListeningTurn();
      }
      return next;
    });
  }

  function handleEndVoiceChat() {
    stopAllVoice();
  }

  useEffect(() => {
    if (!voiceSessionActive) {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [voiceSessionActive]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (prefersReducedMotion) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Autoplay may be blocked in some browsers
      });
    }
  }, [open, prefersReducedMotion, voiceStatus]);

  const statusLabel =
    voiceStatus === "listening"
      ? "Listening..."
      : voiceStatus === "speaking"
        ? "Speaking..."
        : voiceStatus === "muted"
          ? "Muted"
          : "Ready to talk";

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open ? (
          <motion.section
            id="claaps-chatbot-dialog"
            role="dialog"
            aria-modal="false"
            aria-label="Ask Sandesh — CLAAPS AI Video Assistant"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: prefersReducedMotion ? 0 : 12,
              scale: prefersReducedMotion ? 1 : 0.97,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-auto flex h-[520px] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] max-w-[396px] flex-col overflow-hidden rounded-2xl border border-line bg-[#0D0A3B] shadow-elevated"
          >
            {/* Unified Navy Header */}
            <div className="shrink-0 border-b border-white/10 bg-[#0D0A3B] px-4 py-3.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <SandeshAvatar size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold leading-tight">
                      Sandesh
                    </p>
                    <p className="truncate text-[11px] text-white/75">
                      CLAAPS AI Video Assistant
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    toggleButtonRef.current?.focus();
                  }}
                  className="rounded-md p-1.5 text-white/80 hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Close Sandesh assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {voiceNotice ? (
              <div
                role="status"
                className="flex shrink-0 items-start justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
              >
                <span>{voiceNotice}</span>
                <button
                  type="button"
                  onClick={() => setVoiceNotice(null)}
                  className="shrink-0 font-semibold text-amber-700 hover:text-amber-900"
                  aria-label="Dismiss voice notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* VIDEO SLIDE — CLAAPS Visual Stage & Local HTML5 Video */}
            <div className="flex min-h-0 flex-1 flex-col justify-between bg-gradient-to-b from-[#0D0A3B] via-[#151053] to-[#0D0A3B] p-4 text-white">
              <div className="space-y-3">
                {/* Video stage synced with live voice/speaking state */}
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border-2 bg-[#09062D] transition-all ${
                    voiceStatus === "speaking"
                      ? "border-emerald-400/90 shadow-[0_0_24px_rgba(52,211,153,0.35)]"
                      : voiceStatus === "listening"
                        ? "border-[#E62E2D] shadow-[0_0_24px_rgba(230,46,45,0.4)]"
                        : "border-white/20"
                  }`}
                >
                  {hasAvatarVideo && !videoFailed ? (
                    <video
                      ref={videoRef}
                      src="/video/sandesh-avatar.mp4"
                      poster="/brand/claaps-logo.png"
                      autoPlay={!prefersReducedMotion}
                      muted
                      loop
                      playsInline
                      onError={() => setVideoFailed(true)}
                      className="h-full w-full object-cover"
                      aria-label="Sandesh AI video agent"
                    />
                  ) : (
                    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,_rgba(56,48,163,0.55),_rgba(13,10,59,0.96)_70%)] p-4 text-center">
                      <div
                        className="pointer-events-none absolute inset-0 opacity-[0.14]"
                        style={{
                          backgroundImage:
                            "radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)",
                          backgroundSize: "18px 18px",
                        }}
                        aria-hidden="true"
                      />

                      <div className="relative flex h-24 w-24 items-center justify-center">
                        {!prefersReducedMotion ? (
                          <>
                            <span
                              className={`claaps-orb-ring absolute inset-0 rounded-full ${
                                voiceStatus === "listening"
                                  ? "bg-[#E62E2D]/45"
                                  : voiceStatus === "speaking"
                                    ? "bg-emerald-400/40"
                                    : "bg-blue-400/20"
                              }`}
                              aria-hidden="true"
                            />
                            <span
                              className={`claaps-orb-ring absolute inset-2.5 rounded-full ${
                                voiceStatus === "listening"
                                  ? "bg-[#E62E2D]/35"
                                  : voiceStatus === "speaking"
                                    ? "bg-emerald-400/30"
                                    : "bg-indigo-300/20"
                              }`}
                              style={{ animationDelay: "0.55s" }}
                              aria-hidden="true"
                            />
                          </>
                        ) : null}
                        <span className="relative z-10">
                          <SandeshMonogram size="lg" />
                        </span>
                      </div>

                      <p className="relative z-10 mt-1 text-xs font-bold tracking-wide text-white">
                        Sandesh &middot; AI Video Agent
                      </p>
                      <p className="relative z-10 text-[10px] text-white/65">
                        CLAAPS Interactive Stage
                      </p>
                    </div>
                  )}

                  {/* Top corner live call timer */}
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          voiceSessionActive ? "bg-emerald-400" : "bg-white/50"
                        }`}
                      />
                      {voiceSessionActive ? "Live" : "Standby"}
                    </span>
                    <span className="rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                      {formatCallDuration(callSeconds)}
                    </span>
                  </div>

                  {/* Bottom status & waveform overlay */}
                  <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm"
                      aria-live="polite"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          voiceStatus === "listening"
                            ? "bg-[#E62E2D] animate-pulse motion-reduce:animate-none"
                            : voiceStatus === "speaking"
                              ? "bg-emerald-400 animate-pulse motion-reduce:animate-none"
                              : voiceStatus === "muted"
                                ? "bg-amber-400"
                                : "bg-white/60"
                        }`}
                      />
                      {statusLabel}
                    </span>

                    {(voiceStatus === "listening" || voiceStatus === "speaking") &&
                    !prefersReducedMotion ? (
                      <span
                        className="inline-flex h-5 items-center gap-0.5 rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2 backdrop-blur-sm"
                        aria-hidden="true"
                      >
                        {WAVE_BAR_HEIGHTS.slice(0, 5).map((pct, i) => (
                          <span
                            key={i}
                            className="claaps-wave-bar w-0.5 rounded-full bg-[#E62E2D]"
                            style={{
                              height: `${Math.max(35, pct)}%`,
                              animationDelay: `${i * 0.1}s`,
                            }}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Live transcript snippet */}
              <div className="my-2.5 max-h-[110px] flex-1 space-y-2 overflow-y-auto rounded-xl border border-white/12 bg-white/5 p-3 text-xs backdrop-blur-sm">
                {lastUserTranscript ? (
                  <p className="text-white/80">
                    <strong className="text-white">You:</strong>{" "}
                    {lastUserTranscript}
                    {lastUserRedacted ? (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-[#E62E2D]/30 px-1.5 py-0.5 text-[10px] text-white">
                        <ShieldAlert className="h-2.5 w-2.5" />
                        Masked
                      </span>
                    ) : null}
                  </p>
                ) : null}
                <p className="leading-relaxed text-white/90">
                  <strong className="text-[#FF6B6A]">Sandesh:</strong>{" "}
                  {lastBotTranscript}
                </p>
              </div>

              {/* Voice controls synced to video frame */}
              <div className="space-y-2">
                {!voiceSessionActive ? (
                  <button
                    type="button"
                    onClick={handleStartVoiceChat}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E62E2D] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    Start Video Call
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        voiceMuted
                          ? "border-amber-300/60 bg-amber-500/25 text-white"
                          : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      {voiceMuted ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          Unmute
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          Mute
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleEndVoiceChat}
                      className="flex items-center justify-center gap-2 rounded-full bg-[#E62E2D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <PhoneOff className="h-4 w-4" />
                      End
                    </button>
                  </div>
                )}
                <p className="text-center text-[10px] text-white/60">
                  Local HTML5 video &amp; browser voice &bull; No external hotlinks
                </p>
              </div>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Minimized Launcher Pill */}
      <button
        ref={toggleButtonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#0D0A3B] py-2 pl-2 pr-4 text-left text-white shadow-elevated ring-1 ring-white/15 transition-colors hover:bg-[#1B1464] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D] focus-visible:ring-offset-2"
        aria-expanded={open}
        aria-controls="claaps-chatbot-dialog"
        aria-label={
          open
            ? "Close Ask Sandesh, CLAAPS AI Assistant"
            : "Open Ask Sandesh, CLAAPS AI Assistant"
        }
      >
        {open ? (
          <>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
              <X className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold">Close</span>
          </>
        ) : (
          <>
            <SandeshAvatar size="sm" />
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold">Ask Sandesh</span>
              <span className="text-[10px] text-white/75">
                CLAAPS AI Video Assistant
              </span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
