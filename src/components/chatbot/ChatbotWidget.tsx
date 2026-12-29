"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  ShieldAlert,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { matchChatbotReply } from "@/content/chatbotFaq";
import { redactPii } from "@/lib/redactPii";
import { SandeshVideoStage } from "./SandeshVideoStage";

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

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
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

function SandeshAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const outerDim = size === "sm" ? "h-9 w-9" : "h-10 w-10";

  return (
    <span className={`relative inline-flex ${outerDim} shrink-0`} aria-hidden="true">
      <span
        className={`inline-flex ${outerDim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1B1464] shadow-sm ring-1 ring-white/25`}
      >
        <Image
          src="/images/sandesh-presenter.jpg"
          alt=""
          width={40}
          height={40}
          className="h-full w-full object-cover object-top"
        />
      </span>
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

  // Video mode session state
  const [isConnecting, setIsConnecting] = useState(false);
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [callInput, setCallInput] = useState("");
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [videoFailed, setVideoFailed] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [lastUserTranscript, setLastUserTranscript] = useState<string>("");
  const [lastUserRedacted, setLastUserRedacted] = useState(false);
  const [lastBotTranscript, setLastBotTranscript] = useState<string>(
    "Hi! Tap “Speak now” or “Start Video Call” to talk with me about CLAAPS AI solutions, Voice Agents, or demos."
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const voiceActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);
  const speechPulseRef = useRef(0);
  const connectTimerRef = useRef<number | null>(null);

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

  function mapSpeechError(code?: string): string {
    switch (code) {
      case "not-allowed":
      case "service-not-allowed":
        return "Microphone permission denied. You can still type below or retry mic access.";
      case "audio-capture":
        return "No microphone detected. Check your device or type your question below.";
      case "aborted":
        return "Voice capture was stopped. Tap Retry Mic when ready.";
      case "network":
        return "Browser speech service hit a network issue. Try again or type below.";
      default:
        return "Microphone unavailable right now. You can continue typing below.";
    }
  }

  function stopAllVoice() {
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
    setIsConnecting(false);
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    setVoiceMuted(false);
    setMicActive(false);
    setMicError(null);
    setVoiceStatus("ready");
    speechPulseRef.current = 0;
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
      utterance.onboundary = () => {
        speechPulseRef.current = 1;
      };
      utterance.onend = () => {
        speechPulseRef.current = 0;
        onComplete?.();
      };
      utterance.onerror = () => {
        speechPulseRef.current = 0;
        onComplete?.();
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceNotice("Unable to play voice reply in this browser.");
      onComplete?.();
    }
  }

  function answerCallPrompt(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const { sanitized, didRedact } = redactPii(trimmed);
    setLastUserTranscript(sanitized);
    setLastUserRedacted(didRedact);

    const match = matchChatbotReply(sanitized);
    const replyText = match
      ? match.answer
      : "I couldn’t find an exact match in our local FAQ yet. You can visit our Contact page for a tailored answer.";

    setLastBotTranscript(replyText);
    setCallInput("");

    if (!voiceMutedRef.current) {
      setVoiceStatus("speaking");
      speakText(replyText, () => {
        if (voiceMutedRef.current) {
          setVoiceStatus("muted");
        } else {
          setVoiceStatus("ready");
        }
      });
    } else {
      setVoiceStatus("muted");
    }
  }

  function handleCallInputSubmit(e: FormEvent) {
    e.preventDefault();
    answerCallPrompt(callInput);
  }

  function beginVoiceListeningTurn() {
    if (!voiceActiveRef.current || voiceMutedRef.current) return;

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        "Browser SpeechRecognition isn't supported here. You can still type questions below."
      );
      setMicActive(false);
      setVoiceStatus("ready");
      return;
    }

    try {
      setMicError(null);
      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const rawTranscript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        setMicActive(false);
        if (!rawTranscript) {
          setVoiceStatus(voiceMutedRef.current ? "muted" : "ready");
          return;
        }
        answerCallPrompt(rawTranscript);
      };

      recognition.onerror = (event) => {
        setMicActive(false);
        setMicError(mapSpeechError(event?.error));
        setVoiceStatus(voiceMutedRef.current ? "muted" : "ready");
      };

      recognition.onend = () => {
        setMicActive(false);
      };

      recognitionRef.current = recognition;
      setMicActive(true);
      setVoiceStatus("listening");
      recognition.start();
    } catch {
      setMicActive(false);
      setMicError("Unable to access microphone. You can type your question below.");
      setVoiceStatus("ready");
    }
  }

  function handleStartVoiceChat(autoListen = false) {
    if (isConnecting || voiceSessionActive) return;
    setVoiceNotice(null);
    setMicError(null);
    setMicActive(false);

    const finishConnect = () => {
      setIsConnecting(false);
      setVoiceSessionActive(true);
      setVoiceMuted(false);
      voiceActiveRef.current = true;
      voiceMutedRef.current = false;

      if (autoListen) {
        beginVoiceListeningTurn();
      } else {
        const greeting = "Hi! How can I help you today?";
        setLastBotTranscript(greeting);
        setVoiceStatus("speaking");
        speakText(greeting, () => {
          if (voiceActiveRef.current && !voiceMutedRef.current) {
            setVoiceStatus("ready");
          }
        });
      }
    };

    if (prefersReducedMotion) {
      finishConnect();
    } else {
      setIsConnecting(true);
      connectTimerRef.current = window.setTimeout(() => {
        connectTimerRef.current = null;
        finishConnect();
      }, 650);
    }
  }

  function handleToggleCallMic() {
    if (!voiceSessionActive) return;
    if (micActive) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setMicActive(false);
      setVoiceStatus(voiceMutedRef.current ? "muted" : "ready");
      return;
    }
    if (voiceMutedRef.current) {
      setVoiceMuted(false);
      voiceMutedRef.current = false;
    }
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
        setMicActive(false);
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        setVoiceStatus("muted");
      } else {
        setVoiceStatus("ready");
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
            aria-label="Ask Sandesh — CLAAPS AI Assistant"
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
            className="pointer-events-auto flex h-[560px] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] max-w-[396px] flex-col overflow-hidden rounded-2xl border border-line bg-[#0D0A3B] shadow-elevated"
          >
            {/* Unified Navy Header + Video Pill */}
            <div className="shrink-0 bg-[#0D0A3B] px-4 pb-3 pt-3.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <SandeshAvatar size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold leading-tight">
                      Sandesh
                    </p>
                    <p className="truncate text-[11px] text-white/75">
                      CLAAPS AI Assistant &bull; Local Mode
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

              {/* Single Video Pill */}
              <div className="mt-3 flex rounded-full bg-white/10 p-1">
                <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  Video
                </span>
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

            {/* VIDEO MODE — Finished CLAAPS Visual Stage & Local HTML5 Video */}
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
                      poster="/images/sandesh-presenter.jpg"
                      autoPlay={!prefersReducedMotion}
                      muted
                      loop
                      playsInline
                      onError={() => setVideoFailed(true)}
                      className="h-full w-full object-cover"
                      aria-label="Sandesh AI video agent"
                    />
                  ) : (
                    <div className="relative h-full w-full overflow-hidden bg-[#09062D]">
                      <SandeshVideoStage
                        voiceStatus={voiceStatus}
                        speechPulseRef={speechPulseRef}
                        prefersReducedMotion={Boolean(prefersReducedMotion)}
                      />
                      {/* Subtle gradient vignette for badge legibility */}
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09062D]/70 via-transparent to-[#09062D]/35"
                        aria-hidden="true"
                      />
                    </div>
                  )}

                  {/* Freshworks-style Connecting Overlay */}
                  {isConnecting ? (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09062D]/75 text-center backdrop-blur-md">
                      <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white motion-reduce:animate-none" />
                      <p className="mt-3 text-xs font-bold text-white">
                        Connecting you to Sandesh
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/75">
                        Joining audio
                      </p>
                    </div>
                  ) : null}

                  {/* Quick "Speak now" mic pill on standby / ready (Freshworks-style) */}
                  {!voiceSessionActive && !isConnecting ? (
                    <button
                      type="button"
                      onClick={() => handleStartVoiceChat(true)}
                      className="absolute bottom-2.5 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/25 bg-[#09062D]/85 px-3 py-1 text-[11px] font-semibold text-white shadow-md backdrop-blur-sm transition-colors hover:bg-[#E62E2D] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Mic className="h-3 w-3" aria-hidden="true" />
                      Speak now
                    </button>
                  ) : null}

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

                  {/* Bottom status & waveform overlay (shown during active call) */}
                  {voiceSessionActive ? (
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
                  ) : null}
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

              {/* Voice controls + inline mic retry */}
              <div className="space-y-2">
                {micError ? (
                  <div
                    role="status"
                    className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/40 bg-amber-500/15 px-2.5 py-2 text-[11px] text-amber-100"
                  >
                    <span className="leading-snug">{micError}</span>
                    <button
                      type="button"
                      onClick={handleToggleCallMic}
                      className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/25"
                    >
                      Retry Mic
                    </button>
                  </div>
                ) : null}

                {!voiceSessionActive ? (
                  <button
                    type="button"
                    disabled={isConnecting}
                    onClick={() => handleStartVoiceChat(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E62E2D] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-accent-dark disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    {isConnecting ? "Connecting..." : "Start Video Call"}
                  </button>
                ) : (
                  <>
                    {/* Quick question chips + inline text input during active call */}
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "AI Solutions", prompt: "Which AI solutions does CLAAPS offer?" },
                        { label: "Voice Agents", prompt: "What can AI Calling / Voice Agents handle?" },
                        { label: "RAG Search", prompt: "How does RAG & Enterprise Knowledge Search work?" },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => answerCallPrompt(chip.prompt)}
                          className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/95 transition-colors hover:border-[#E62E2D]/80 hover:bg-white/20"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={handleCallInputSubmit}
                      className="flex items-center gap-1.5"
                    >
                      <label htmlFor="sandesh-video-input" className="sr-only">
                        Type a question during the call
                      </label>
                      <input
                        id="sandesh-video-input"
                        type="text"
                        value={callInput}
                        onChange={(e) => setCallInput(e.target.value)}
                        placeholder="Type a question during call..."
                        autoComplete="off"
                        className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-white/55 focus:border-white/50 focus:bg-white/15 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E62E2D] text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        aria-label="Send question"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handleToggleCallMic}
                        className={`flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          micActive
                            ? "border-[#E62E2D] bg-[#E62E2D]/30 text-white"
                            : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {micActive ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" />
                            Speak
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        className={`flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          voiceMuted
                            ? "border-amber-300/60 bg-amber-500/25 text-white"
                            : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {voiceMuted ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5" />
                            Unmute
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            Audio
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleEndVoiceChat}
                        className="flex items-center justify-center gap-1.5 rounded-full bg-[#E62E2D] px-3 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <PhoneOff className="h-3.5 w-3.5" />
                        End
                      </button>
                    </div>
                  </>
                )}
                <p className="text-center text-[10px] text-white/60">
                  Local HTML5 video &amp; browser voice &bull; PII masked locally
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
                CLAAPS AI Assistant
              </span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
