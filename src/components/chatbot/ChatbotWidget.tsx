"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  ShieldAlert,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  filterRelatedFaqs,
  getRelatedFaqsByIds,
  getSuggestedFaqs,
  matchChatbotReply,
} from "@/content/chatbotFaq";
import { redactPii } from "@/lib/redactPii";
import type { ChatbotFaqItem } from "@/types/solution";
import type { LiveAvatarSession } from "@heygen/liveavatar-web-sdk";

export interface ChatbotWidgetProps {
  agentName?: string;
  hasAgentVideo?: boolean;
  hasSpeakingVideo?: boolean;
  hasAgentPortrait?: boolean;
  liveAvatarEnabled?: boolean;
  videoSrc?: string;
  speakingVideoSrc?: string;
  portraitSrc?: string;
}

type VoiceStatus = "ready" | "listening" | "speaking" | "muted";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  href?: string;
  linkLabel?: string;
  showDemoAction?: boolean;
  relatedIds?: string[];
  redacted?: boolean;
}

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

const WAVE_BAR_HEIGHTS = [34, 62, 92, 54, 100, 74, 46, 84, 38];

function AgentPortraitAvatar({
  src,
  alt,
  failed,
  onError,
  size = "md",
}: {
  src: string;
  alt: string;
  failed: boolean;
  onError: () => void;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-8 w-8" : "h-9 w-9";

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#2B228F] via-[#1B1464] to-[#0D0A3B] shadow-sm ring-1 ring-white/25`}
    >
      {!failed ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          onError={onError}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <User className="h-4 w-4 text-white/80" aria-hidden="true" />
      )}
    </span>
  );
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function mapSpeechError(code?: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow mic permission in your browser's address bar, or type below.";
    case "audio-capture":
      return "No working microphone found. Check your audio input or type below.";
    case "no-speech":
      return "Didn't catch any speech. Tap the mic to try again, or type below.";
    case "aborted":
      return "Voice input stopped. Tap the mic when ready.";
    case "network":
      return "Speech service hit a network issue. Retry or type below.";
    default:
      return "Microphone unavailable right now. You can keep typing below.";
  }
}

export function ChatbotWidget({
  agentName = "Sandesh",
  hasAgentVideo = false,
  hasSpeakingVideo = false,
  hasAgentPortrait = true,
  liveAvatarEnabled = false,
  videoSrc = "/video/agent-loop.mp4",
  speakingVideoSrc = "/video/agent-speaking.mp4",
  portraitSrc = "/images/agent-portrait.jpg",
}: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [stageExpanded, setStageExpanded] = useState(true);
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [idleVideoFailed, setIdleVideoFailed] = useState(false);
  const [speakingVideoFailed, setSpeakingVideoFailed] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(!hasAgentPortrait);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [isTyping, setIsTyping] = useState(false);
  const [liveConnecting, setLiveConnecting] = useState(false);
  const [liveStreamReady, setLiveStreamReady] = useState(false);

  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "bot",
      text: `Hi! I’m ${agentName}, your CLAAPS AI Assistant. Ask about AI solutions, Voice Agents, RAG search, workflow automation, or security.`,
      showDemoAction: true,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const idleVideoRef = useRef<HTMLVideoElement>(null);
  const speakingVideoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const liveSessionRef = useRef<LiveAvatarSession | null>(null);
  const liveReadyRef = useRef(false);
  const connectGenRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const ttsEnabledRef = useRef(ttsEnabled);
  const prefersReducedMotion = useReducedMotion();

  ttsEnabledRef.current = ttsEnabled;
  liveReadyRef.current = liveStreamReady;

  const suggestedFaqs = useMemo(() => getSuggestedFaqs(), []);

  const relatedSuggestions = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return [];
    return filterRelatedFaqs(trimmed, 4);
  }, [input]);

  const showTypingMatches =
    input.trim().length > 0 && relatedSuggestions.length > 0;
  const showEmptySuggestions = input.trim().length === 0 && inputFocused;

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [messages, isTyping, micActive, open, prefersReducedMotion]);

  useEffect(() => {
    if (!callActive) {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  useEffect(() => {
    const idleVid = idleVideoRef.current;
    const speakVid = speakingVideoRef.current;
    if (!stageExpanded || !open) return;

    if (prefersReducedMotion) {
      idleVid?.pause();
      speakVid?.pause();
      return;
    }

    idleVid?.play().catch(() => {
      // Autoplay may be blocked by browser policy
    });
    if (voiceStatus === "speaking") {
      speakVid?.play().catch(() => {
        // Autoplay may be blocked by browser policy
      });
    } else {
      speakVid?.pause();
    }
  }, [stageExpanded, open, voiceStatus, prefersReducedMotion]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else {
      endCall();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [input]);

  useEffect(() => {
    if (!open) return;
    const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (inputFocused && input.trim().length > 0) {
          setInput("");
          setActiveIndex(-1);
        } else {
          setOpen(false);
          toggleButtonRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [open, inputFocused, input]);

  useEffect(() => {
    return () => {
      endCall();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopLiveSession() {
    connectGenRef.current += 1;
    setLiveConnecting(false);
    setLiveStreamReady(false);
    liveReadyRef.current = false;

    const session = liveSessionRef.current;
    liveSessionRef.current = null;
    if (session) {
      session.stop().catch(() => {
        // Ignore teardown errors on already-closed sessions
      });
    }
    const vid = liveVideoRef.current;
    if (vid) {
      vid.srcObject = null;
    }
  }

  function endCall() {
    stopLiveSession();
    setCallActive(false);
    setMicActive(false);
    setMicError(null);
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

  async function startCall() {
    // Decoupled from mic permission: starts stage & timer immediately
    setMicError(null);
    setCallActive(true);
    setStageExpanded(true);

    let shouldTryLive = liveAvatarEnabled;
    if (!shouldTryLive) {
      // Runtime check in case env vars were added without a static rebuild
      try {
        const statusRes = await fetch("/api/avatar/token", {
          method: "GET",
          cache: "no-store",
        });
        const statusData = (await statusRes.json().catch(() => null)) as {
          enabled?: boolean;
        } | null;
        shouldTryLive = Boolean(statusData?.enabled);
      } catch {
        shouldTryLive = false;
      }
    }

    if (!shouldTryLive) {
      setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
      return;
    }

    // Enable audio output on explicit user click so WebRTC audio is unblocked
    setTtsEnabled(true);
    ttsEnabledRef.current = true;
    setLiveConnecting(true);
    setVoiceStatus("ready");

    const myGen = connectGenRef.current + 1;
    connectGenRef.current = myGen;

    try {
      const tokenRes = await fetch("/api/avatar/token", {
        method: "POST",
        cache: "no-store",
      });
      const tokenData = (await tokenRes.json().catch(() => null)) as {
        sessionToken?: string;
        error?: string;
      } | null;

      if (connectGenRef.current !== myGen) return;

      if (!tokenRes.ok || !tokenData?.sessionToken) {
        setLiveConnecting(false);
        setMicError(
          tokenData?.error ||
            "Live avatar is unavailable right now. Continuing in local mode."
        );
        return;
      }

      const { LiveAvatarSession, SessionEvent, AgentEventsEnum } = await import(
        "@heygen/liveavatar-web-sdk"
      );

      if (connectGenRef.current !== myGen) return;

      const session = new LiveAvatarSession(tokenData.sessionToken, {
        autoKeepAlive: true,
        voiceChat: {
          autoStart: false,
          defaultMuted: true,
        },
      });

      session.on(SessionEvent.SESSION_STREAM_READY, () => {
        if (connectGenRef.current !== myGen) return;
        const vid = liveVideoRef.current;
        if (vid) {
          vid.muted = !ttsEnabledRef.current;
          session.attach(vid);
          vid.play().catch(() => {
            // Autoplay fallback handled by user interaction
          });
        }
        setLiveConnecting(false);
        setLiveStreamReady(true);
        liveReadyRef.current = true;
        setVoiceStatus("ready");
      });

      session.on(AgentEventsEnum.AVATAR_SPEAK_STARTED, () => {
        if (connectGenRef.current !== myGen) return;
        setVoiceStatus("speaking");
      });

      session.on(AgentEventsEnum.AVATAR_SPEAK_ENDED, () => {
        if (connectGenRef.current !== myGen) return;
        setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
      });

      session.on(SessionEvent.SESSION_DISCONNECTED, () => {
        if (connectGenRef.current !== myGen) return;
        liveSessionRef.current = null;
        setLiveConnecting(false);
        setLiveStreamReady(false);
        liveReadyRef.current = false;
        setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
      });

      liveSessionRef.current = session;
      await session.start();

      if (connectGenRef.current !== myGen) {
        session.stop().catch(() => {});
        return;
      }

      setLiveConnecting(false);
    } catch {
      if (connectGenRef.current !== myGen) return;
      stopLiveSession();
      setMicError(
        "Could not connect live video avatar. Continuing in local mode."
      );
      setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
    }
  }

  function speakText(text: string) {
    if (!ttsEnabledRef.current) return;

    // Prefer real-time WebRTC LiveAvatar lip-sync when connected
    if (liveReadyRef.current && liveSessionRef.current) {
      try {
        liveSessionRef.current.repeat(text);
        return;
      } catch {
        // Fall through to browser speechSynthesis if repeat fails
      }
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setMicError("Audio playback (SpeechSynthesis) is not supported in this browser.");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = () => setVoiceStatus("speaking");
      utterance.onend = () => setVoiceStatus("ready");
      utterance.onerror = () => setVoiceStatus("ready");
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceStatus("ready");
    }
  }

  function handleToggleTts() {
    setTtsEnabled((prev) => {
      const next = !prev;
      ttsEnabledRef.current = next;
      if (liveVideoRef.current) {
        liveVideoRef.current.muted = !next;
      }
      if (!next) {
        if (liveSessionRef.current && liveReadyRef.current) {
          try {
            liveSessionRef.current.interrupt();
          } catch {
            // ignore
          }
        }
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        if (!micActive) setVoiceStatus("muted");
      } else {
        setMicError(null);
        if (!micActive) setVoiceStatus("ready");
      }
      return next;
    });
  }

  async function handleToggleMic() {
    if (micActive) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setMicActive(false);
      setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        "Voice input isn't supported in this browser. Try Chrome or Edge, or type below."
      );
      return;
    }

    // Stop any previous recognition or active avatar/TTS speech before acquiring mic
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (liveSessionRef.current && liveReadyRef.current) {
      try {
        liveSessionRef.current.interrupt();
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setMicError(null);

    // Explicitly request microphone permission via getUserMedia first so the
    // browser prompts reliably instead of failing silently in SpeechRecognition.
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const errName = err instanceof Error ? err.name : "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          setMicError(
            "Microphone access is blocked. Allow mic permission in your browser's address bar, or type below."
          );
        } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          setMicError("No working microphone found. Check your audio input or type below.");
        } else {
          setMicError("Unable to access microphone. Please check permissions or type below.");
        }
        setMicActive(false);
        setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
        return;
      }
    }

    try {
      if (!callActive) {
        setCallActive(true);
        setStageExpanded(true);
      }

      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        setMicActive(false);
        recognitionRef.current = null;
        setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
        if (transcript) {
          sendFreeText(transcript);
        }
      };

      recognition.onerror = (event) => {
        setMicActive(false);
        recognitionRef.current = null;
        setMicError(mapSpeechError(event?.error));
        setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
      };

      recognition.onend = () => {
        setMicActive(false);
        recognitionRef.current = null;
        setVoiceStatus((prev) =>
          prev === "listening"
            ? ttsEnabledRef.current
              ? "ready"
              : "muted"
            : prev
        );
      };

      recognitionRef.current = recognition;
      setMicActive(true);
      setVoiceStatus("listening");
      recognition.start();
    } catch {
      setMicActive(false);
      recognitionRef.current = null;
      setMicError("Unable to start microphone. You can continue typing below.");
      setVoiceStatus(ttsEnabledRef.current ? "ready" : "muted");
    }
  }

  function shouldOfferDemoButton(item: ChatbotFaqItem | null): boolean {
    if (!item) return true;
    return (
      item.followUpHref === "/contact" ||
      item.category === "Demo Requests" ||
      item.category === "AI Solutions" ||
      item.category === "Voice Agents"
    );
  }

  function appendBotReply(botMsg: ChatMessage) {
    setIsTyping(true);
    const delay = prefersReducedMotion ? 0 : 220;
    window.setTimeout(() => {
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
      speakText(botMsg.text);
    }, delay);
  }

  function askFaq(faq: ChatbotFaqItem) {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: faq.question,
    };
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      role: "bot",
      text: faq.answer,
      href: faq.followUpHref,
      linkLabel: faq.followUpLabel,
      showDemoAction: shouldOfferDemoButton(faq),
      relatedIds: faq.relatedIds,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setActiveIndex(-1);
    appendBotReply(botMsg);
  }

  function sendFreeText(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const { sanitized, didRedact } = redactPii(trimmed);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: sanitized,
      redacted: didRedact,
    };

    const match = matchChatbotReply(sanitized);
    const botMsg: ChatMessage = match
      ? {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          text: match.answer,
          href: match.followUpHref,
          linkLabel: match.followUpLabel,
          showDemoAction: shouldOfferDemoButton(match),
          relatedIds: match.relatedIds,
        }
      : {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          text: "I couldn’t find an exact match in our local FAQ yet. You can book a demo or send a quick note on our Contact page.",
          href: "/contact",
          linkLabel: "Contact our team",
          showDemoAction: true,
        };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setActiveIndex(-1);
    appendBotReply(botMsg);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (showTypingMatches && activeIndex >= 0 && relatedSuggestions[activeIndex]) {
      askFaq(relatedSuggestions[activeIndex]);
      return;
    }
    sendFreeText(input);
  }

  function handleInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (!showTypingMatches) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < relatedSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : relatedSuggestions.length - 1
      );
    }
  }

  const listboxId = "claaps-related-questions-listbox";
  const statusLabel = liveConnecting
    ? "Connecting..."
    : micActive
      ? "Listening..."
      : voiceStatus === "speaking"
        ? "Speaking..."
        : liveStreamReady
          ? "Live HD"
          : callActive
            ? "Live"
            : "Standby";

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open ? (
          <motion.section
            id="claaps-chatbot-dialog"
            role="dialog"
            aria-modal="false"
            aria-label={`${agentName} — AI Assistant`}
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
            className="pointer-events-auto flex h-[600px] max-h-[calc(100dvh-5rem)] w-[calc(100vw-2rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-elevated"
          >
            {/* 1. CLEAN HEADER (Parameterized Name + "AI Assistant" + Close) */}
            <header className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-[#0D0A3B] via-[#130E4D] to-[#1B1464] px-4 py-3 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative shrink-0">
                  <AgentPortraitAvatar
                    src={portraitSrc}
                    alt={`${agentName} portrait`}
                    failed={portraitFailed}
                    onError={() => setPortraitFailed(true)}
                    size="md"
                  />
                  <span
                    className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0D0A3B] bg-emerald-400"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-75 animate-ping motion-reduce:hidden" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-bold leading-tight">
                      {agentName}
                    </p>
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/95">
                      AI
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-white/75">
                    AI Assistant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  toggleButtonRef.current?.focus();
                }}
                className="rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={`Close ${agentName}`}
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* 2. STACKED 16:9 VIDEO STAGE (Top) */}
            <div className="shrink-0 bg-[#0D0A3B]">
              {stageExpanded ? (
                <div className="relative aspect-video w-full overflow-hidden bg-[#09062D]">
                  {/* Base layer: clean portrait (no artificial CSS bounce) */}
                  {!portraitFailed ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={portraitSrc}
                      alt={`${agentName} presenter portrait`}
                      onError={() => setPortraitFailed(true)}
                      className="absolute inset-0 h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(56,48,163,0.6),_rgba(13,10,59,0.96)_72%)]">
                      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10">
                        <User className="h-8 w-8 text-white/75" aria-hidden="true" />
                      </span>
                    </div>
                  )}

                  {/* Optional idle looping video cross-faded cleanly over portrait */}
                  {hasAgentVideo && !idleVideoFailed ? (
                    <video
                      ref={idleVideoRef}
                      src={videoSrc}
                      autoPlay={!prefersReducedMotion}
                      muted
                      loop
                      playsInline
                      onError={() => setIdleVideoFailed(true)}
                      className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
                        voiceStatus === "speaking" &&
                        hasSpeakingVideo &&
                        !speakingVideoFailed
                          ? "opacity-0"
                          : "opacity-100"
                      }`}
                      aria-label={`${agentName} video stage`}
                    />
                  ) : null}

                  {/* Optional speaking video cross-faded in when speechSynthesis is active */}
                  {hasSpeakingVideo && !speakingVideoFailed ? (
                    <video
                      ref={speakingVideoRef}
                      src={speakingVideoSrc}
                      preload="auto"
                      muted
                      loop
                      playsInline
                      onError={() => setSpeakingVideoFailed(true)}
                      className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
                        voiceStatus === "speaking" && !liveStreamReady
                          ? "opacity-100"
                          : "opacity-0"
                      }`}
                      aria-label={`${agentName} speaking video`}
                    />
                  ) : null}

                  {/* Real-time HeyGen LiveAvatar WebRTC stream */}
                  <video
                    ref={liveVideoRef}
                    autoPlay
                    playsInline
                    muted={!ttsEnabled}
                    className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
                      liveStreamReady ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                    aria-label={`${agentName} live interactive video`}
                  />

                  {/* Connecting overlay while establishing WebRTC session */}
                  {liveConnecting ? (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#09062D]/70 text-center backdrop-blur-sm">
                      <span className="h-9 w-9 animate-spin rounded-full border-2 border-white/25 border-t-white motion-reduce:animate-none" />
                      <p className="mt-2.5 text-xs font-bold text-white">
                        Connecting to {agentName}
                      </p>
                      <p className="text-[10px] text-white/75">
                        Starting live video &amp; lip-sync
                      </p>
                    </div>
                  ) : null}

                  {/* Subtle dark scrim so controls & waveform remain legible over portrait */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0A3B]/80 via-transparent to-[#0D0A3B]/35"
                    aria-hidden="true"
                  />

                  {/* Subtle active speaking/listening ring */}
                  {(micActive || voiceStatus === "speaking") &&
                  !prefersReducedMotion ? (
                    <div
                      className={`pointer-events-none absolute inset-0 ring-2 ring-inset ${
                        micActive ? "ring-[#E62E2D]" : "ring-emerald-400/90"
                      }`}
                      aria-hidden="true"
                    />
                  ) : null}

                  {/* Waveform indicator above controls when listening or speaking */}
                  {(micActive || voiceStatus === "speaking") &&
                  !prefersReducedMotion ? (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-14 flex h-5 items-center justify-center gap-1"
                      aria-hidden="true"
                    >
                      {WAVE_BAR_HEIGHTS.map((pct, i) => (
                        <span
                          key={i}
                          className="claaps-wave-bar w-1 rounded-full bg-[#E62E2D]"
                          style={{
                            height: `${pct}%`,
                            animationDelay: `${i * 0.08}s`,
                          }}
                        />
                      ))}
                    </div>
                  ) : null}

                  {/* Top status & timer pill */}
                  <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm"
                      aria-live="polite"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          micActive
                            ? "bg-[#E62E2D] animate-pulse motion-reduce:animate-none"
                            : voiceStatus === "speaking"
                              ? "bg-emerald-400 animate-pulse motion-reduce:animate-none"
                              : callActive
                                ? "bg-emerald-400"
                                : "bg-white/55"
                        }`}
                      />
                      {statusLabel}
                    </span>
                    <span className="rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                      {formatCallDuration(callSeconds)}
                    </span>
                  </div>

                  {/* Floating Control Bar near bottom of video */}
                  <div className="absolute inset-x-0 bottom-2.5 flex justify-center px-3">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0D0A3B]/85 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
                      <button
                        type="button"
                        onClick={handleToggleMic}
                        aria-pressed={micActive}
                        aria-label={micActive ? "Mute microphone" : "Speak using microphone"}
                        title={micActive ? "Stop listening" : "Speak"}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          micActive
                            ? "bg-[#E62E2D] text-white"
                            : "bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {micActive ? (
                          <Mic className="h-4 w-4" />
                        ) : (
                          <MicOff className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleTts}
                        aria-pressed={ttsEnabled}
                        aria-label={ttsEnabled ? "Disable voice replies" : "Enable voice replies"}
                        title={ttsEnabled ? "Audio replies on" : "Audio replies off"}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          ttsEnabled
                            ? "bg-blue-600 text-white"
                            : "bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {ttsEnabled ? (
                          <Volume2 className="h-4 w-4" />
                        ) : (
                          <VolumeX className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setStageExpanded(false)}
                        aria-expanded={true}
                        aria-label="Collapse video stage"
                        title="Collapse video"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>

                      {callActive ? (
                        <button
                          type="button"
                          onClick={endCall}
                          aria-label="End call"
                          title="End call"
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#E62E2D] px-3 text-[11px] font-bold text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <PhoneOff className="h-3.5 w-3.5" />
                          End
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startCall}
                          aria-label="Start call"
                          title="Start call"
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#E62E2D] px-3 text-[11px] font-bold text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          Start
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-white">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/80">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        callActive ? "bg-emerald-400" : "bg-white/50"
                      }`}
                    />
                    Video stage collapsed &middot; {formatCallDuration(callSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStageExpanded(true)}
                    aria-expanded={false}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/20"
                  >
                    <ChevronDown className="h-3 w-3" />
                    Expand
                  </button>
                </div>
              )}

              {/* Inline non-blocking mic error notice with Retry Mic */}
              {micError ? (
                <div
                  role="status"
                  className="flex items-center justify-between gap-2 border-t border-amber-300/30 bg-amber-500/20 px-3 py-1.5 text-[11px] text-amber-100"
                >
                  <span className="leading-snug">{micError}</span>
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-white/25"
                  >
                    Retry Mic
                  </button>
                </div>
              ) : null}
            </div>

            {/* 3. SCROLLABLE CHAT THREAD (Middle) */}
            <div
              className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-surface-muted px-4 py-4"
              aria-live="polite"
            >
              {messages.map((msg) => {
                const followUps = msg.relatedIds
                  ? getRelatedFaqsByIds(msg.relatedIds)
                  : [];

                return (
                  <motion.div
                    key={msg.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.22,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="space-y-2"
                  >
                    <div
                      className={`flex ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "rounded-br-sm bg-[#0D0A3B] text-white"
                            : "rounded-bl-sm border border-line bg-white text-ink shadow-sm"
                        }`}
                      >
                        <p>{msg.text}</p>
                        {msg.redacted ? (
                          <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] text-white/90">
                            <ShieldAlert className="h-3 w-3 shrink-0" />
                            Sensitive details masked locally
                          </p>
                        ) : null}

                        {msg.role === "bot" &&
                        (msg.showDemoAction || (msg.href && msg.linkLabel)) ? (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {msg.showDemoAction ? (
                              <Link
                                href="/contact"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#E62E2D] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-brand-accent-dark"
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                Book a demo
                              </Link>
                            ) : null}
                            {msg.href &&
                            msg.linkLabel &&
                            msg.href !== "/contact" ? (
                              <Link
                                href={msg.href}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D0A3B] hover:text-[#E62E2D] hover:underline"
                              >
                                {msg.linkLabel}
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {msg.role === "bot" && followUps.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pl-1">
                        {followUps.map((rel) => (
                          <button
                            key={`${msg.id}-${rel.id}`}
                            type="button"
                            onClick={() => askFaq(rel)}
                            className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-left text-[11px] font-medium text-[#0D0A3B] transition-colors hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0A3B]"
                          >
                            {rel.question}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </motion.div>
                );
              })}

              {/* Typing / listening indicator bubble */}
              {isTyping || micActive ? (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-line bg-white px-3.5 py-2.5 text-xs font-medium text-ink-muted shadow-sm">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0D0A3B]/60 animate-bounce motion-reduce:animate-none" />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#E62E2D]/75 animate-bounce motion-reduce:animate-none"
                        style={{ animationDelay: "0.15s" }}
                      />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#0D0A3B]/60 animate-bounce motion-reduce:animate-none"
                        style={{ animationDelay: "0.3s" }}
                      />
                    </span>
                    <span>{micActive ? "Listening..." : "Thinking..."}</span>
                  </div>
                </div>
              ) : null}

              {messages.length === 1 ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    Suggested questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedFaqs.slice(0, 4).map((faq) => (
                      <button
                        key={faq.id}
                        type="button"
                        onClick={() => askFaq(faq)}
                        className="rounded-full border border-line-strong bg-white px-3 py-1.5 text-left text-[11px] font-medium text-[#0D0A3B] transition-colors hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0A3B]"
                      >
                        {faq.question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            {/* 4. COMPOSER (Bottom) */}
            <div className="shrink-0 border-t border-line bg-white">
              {showTypingMatches ? (
                <div className="border-b border-line bg-surface-muted/70 px-3 py-2">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    Related questions
                  </p>
                  <ul
                    id={listboxId}
                    role="listbox"
                    aria-label="Related FAQ questions"
                    className="space-y-1"
                  >
                    {relatedSuggestions.map((faq, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <li
                          key={faq.id}
                          id={`${listboxId}-opt-${idx}`}
                          role="option"
                          aria-selected={isActive}
                        >
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => askFaq(faq)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? "bg-[#0D0A3B] text-white"
                                : "bg-white text-ink hover:bg-[#0D0A3B]/5"
                            }`}
                          >
                            <span className="font-medium leading-snug">
                              {faq.question}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : "bg-surface-subtle text-ink-muted"
                              }`}
                            >
                              {faq.category}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : showEmptySuggestions ? (
                <div className="border-b border-line bg-surface-muted/70 px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedFaqs.slice(0, 4).map((faq) => (
                      <button
                        key={`chip-${faq.id}`}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => askFaq(faq)}
                        className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-[10px] font-medium text-[#0D0A3B] hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5"
                      >
                        {faq.category}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 p-3 pb-2"
                role="search"
                aria-label={`Ask ${agentName}`}
              >
                <label htmlFor="claaps-chat-input" className="sr-only">
                  Ask {agentName} a question
                </label>
                <input
                  ref={inputRef}
                  id="claaps-chat-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setTimeout(() => setInputFocused(false), 120)}
                  onKeyDown={handleInputKeyDown}
                  placeholder={`Ask ${agentName} a question`}
                  role="combobox"
                  aria-expanded={showTypingMatches}
                  aria-controls={showTypingMatches ? listboxId : undefined}
                  aria-activedescendant={
                    showTypingMatches && activeIndex >= 0
                      ? `${listboxId}-opt-${activeIndex}`
                      : undefined
                  }
                  aria-autocomplete="list"
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-full border border-line-strong bg-surface-muted px-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-[#0D0A3B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D0A3B]/15"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E62E2D] text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D]"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <p className="px-4 pb-2.5 text-[10px] text-ink-muted">
                Local mode &bull; Emails, phones, cards &amp; API keys masked locally.
              </p>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Minimized Launcher Pill — Waveform Corner Dock with circular CLAAPS logo */}
      <motion.button
        ref={toggleButtonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.015 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="group pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl bg-[#0D0A3B] px-3.5 py-2.5 text-left text-white shadow-[0_14px_34px_-8px_rgba(13,10,59,0.55)] ring-1 ring-white/15 transition-all hover:bg-[#140F52] hover:ring-[#E62E2D]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D] focus-visible:ring-offset-2"
        aria-expanded={open}
        aria-controls="claaps-chatbot-dialog"
        aria-label={open ? `Close ${agentName}` : `Open ${agentName}, AI Assistant`}
      >
        {open ? (
          <>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 transition-colors group-hover:bg-white/20">
              <X className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold">Close</span>
          </>
        ) : (
          <>
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-sm ring-1 ring-white/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/claaps-icon.png"
                alt="CLAAPS"
                className="h-full w-full object-contain"
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0D0A3B] bg-emerald-400"
                aria-hidden="true"
              >
                <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-75 animate-ping motion-reduce:hidden" />
              </span>
            </span>

            <span className="text-xs font-bold tracking-tight text-white">
              Ask Sandesh
            </span>

            <span
              className="flex h-4 items-center gap-0.5 pl-0.5"
              aria-hidden="true"
            >
              <span
                className={`w-0.5 rounded-full bg-[#E62E2D] ${
                  prefersReducedMotion ? "h-2" : "claaps-wave-bar h-2"
                }`}
                style={{ animationDelay: "0s" }}
              />
              <span
                className={`w-0.5 rounded-full bg-[#E62E2D] ${
                  prefersReducedMotion ? "h-4" : "claaps-wave-bar h-4"
                }`}
                style={{ animationDelay: "0.15s" }}
              />
              <span
                className={`w-0.5 rounded-full bg-white/80 ${
                  prefersReducedMotion ? "h-2.5" : "claaps-wave-bar h-3"
                }`}
                style={{ animationDelay: "0.3s" }}
              />
              <span
                className={`w-0.5 rounded-full bg-[#E62E2D] ${
                  prefersReducedMotion ? "h-3.5" : "claaps-wave-bar h-3.5"
                }`}
                style={{ animationDelay: "0.45s" }}
              />
            </span>
          </>
        )}
      </motion.button>
    </div>
  );
}
