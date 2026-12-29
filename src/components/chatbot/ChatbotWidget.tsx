"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Mic,
  MicOff,
  PanelTop,
  PhoneCall,
  PhoneOff,
  Search,
  Send,
  ShieldAlert,
  Video,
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
  chatbotGreeting,
  filterRelatedFaqs,
  getRelatedFaqsByIds,
  getSuggestedFaqs,
  matchChatbotReply,
} from "@/content/chatbotFaq";
import { redactPii } from "@/lib/redactPii";
import type { ChatbotFaqItem } from "@/types/solution";

interface ChatbotWidgetProps {
  hasAvatarVideo?: boolean;
}

type WidgetMode = "chat" | "voice" | "video" | "split";
type VoiceStatus = "ready" | "listening" | "speaking" | "muted";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  href?: string;
  linkLabel?: string;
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

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "bot",
    text: `Hi! I’m Sandesh, your CLAAPS AI Assistant. ${chatbotGreeting.replace(/^Hi! I’m the CLAAPS Assistant\.\s*/i, "")}`,
  },
];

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
  const [mode, setMode] = useState<WidgetMode>("chat");
  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  // Chat-mode voice helpers
  const [isListeningChat, setIsListeningChat] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Voice & video mode session state
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [callInput, setCallInput] = useState("");
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [videoFailed, setVideoFailed] = useState(false);
  const [stageCollapsed, setStageCollapsed] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [lastUserTranscript, setLastUserTranscript] = useState<string>("");
  const [lastUserRedacted, setLastUserRedacted] = useState(false);
  const [lastBotTranscript, setLastBotTranscript] = useState<string>(
    "Tap “Start Voice Chat” to ask me about CLAAPS AI solutions, Voice Agents, RAG search, or demos."
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const voiceActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  voiceActiveRef.current = voiceSessionActive;
  voiceMutedRef.current = voiceMuted;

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
    if (open && mode === "chat") {
      endRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [messages, open, mode, prefersReducedMotion]);

  useEffect(() => {
    if (open && mode === "chat") {
      inputRef.current?.focus();
    }
    if (!open) {
      stopAllVoice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [input]);

  useEffect(() => {
    if (!open) return;
    const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mode === "chat" && inputFocused && input.trim().length > 0) {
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
  }, [open, mode, inputFocused, input]);

  useEffect(() => {
    return () => {
      stopAllVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    setVoiceMuted(false);
    setMicActive(false);
    setMicError(null);
    setVoiceStatus("ready");
    setIsListeningChat(false);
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

  function handleToggleChatVoiceReply() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Voice replies (SpeechSynthesis) are not supported in this browser.");
      return;
    }
    setVoiceNotice(null);
    setVoiceReplyEnabled((prev) => {
      const next = !prev;
      if (!next) window.speechSynthesis.cancel();
      return next;
    });
  }

  function handleChatMicToggle() {
    if (isListeningChat) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningChat(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(
        "Voice input (SpeechRecognition) is not supported in this browser. Try Chrome or Edge, or type below."
      );
      return;
    }

    try {
      setVoiceNotice(null);
      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        if (transcript) {
          setInput(transcript);
          inputRef.current?.focus();
        }
      };

      recognition.onerror = () => {
        setVoiceNotice("Could not capture voice input. Check microphone permissions or type instead.");
        setIsListeningChat(false);
      };

      recognition.onend = () => setIsListeningChat(false);

      recognitionRef.current = recognition;
      setIsListeningChat(true);
      recognition.start();
    } catch {
      setVoiceNotice("Unable to start voice recognition in this browser.");
      setIsListeningChat(false);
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

    // Keep chat history in sync across mode switches
    const userMsg: ChatMessage = {
      id: `vu-${Date.now()}`,
      role: "user",
      text: sanitized,
      redacted: didRedact,
    };
    const botMsg: ChatMessage = {
      id: `vb-${Date.now() + 1}`,
      role: "bot",
      text: replyText,
      href: match ? match.followUpHref : "/contact",
      linkLabel: match ? match.followUpLabel : "Go to Contact page",
      relatedIds: match?.relatedIds,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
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
        // Keep the active call alive — show inline retry notice instead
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

  function handleStartVoiceChat() {
    // Decoupled from mic permission: enters active stage immediately without forcing SpeechRecognition
    setVoiceNotice(null);
    setMicError(null);
    setMicActive(false);
    setVoiceSessionActive(true);
    setVoiceMuted(false);
    voiceActiveRef.current = true;
    voiceMutedRef.current = false;
    setVoiceStatus("ready");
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
    if (!vid || (mode !== "video" && mode !== "split")) return;
    if (prefersReducedMotion) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Autoplay may be blocked in some browsers
      });
    }
  }, [mode, prefersReducedMotion, voiceStatus, stageCollapsed]);

  function switchMode(nextMode: WidgetMode) {
    if (nextMode === mode) return;
    if (mode === "chat" && nextMode !== "chat") {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningChat(false);
    } else if (nextMode === "chat") {
      stopAllVoice();
    }
    setVoiceNotice(null);
    setMode(nextMode);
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
      relatedIds: faq.relatedIds,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
    setActiveIndex(-1);
    if (voiceReplyEnabled) speakText(faq.answer);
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
    const botReplyText = match
      ? match.answer
      : "I couldn’t find an exact match in our local FAQ yet. Please reach out on our Contact page and our team will gladly help with your specific question.";

    const botMsg: ChatMessage = match
      ? {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          text: botReplyText,
          href: match.followUpHref,
          linkLabel: match.followUpLabel,
          relatedIds: match.relatedIds,
        }
      : {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          text: botReplyText,
          href: "/contact",
          linkLabel: "Go to Contact page",
        };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
    setActiveIndex(-1);
    if (voiceReplyEnabled) speakText(botReplyText);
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
            className="pointer-events-auto flex h-[560px] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] max-w-[396px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-elevated"
          >
            {/* Unified Navy Header + Mode Switcher */}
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
                <div className="flex shrink-0 items-center gap-1">
                  {mode === "chat" ? (
                    <button
                      type="button"
                      onClick={handleToggleChatVoiceReply}
                      className={`rounded-md p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        voiceReplyEnabled
                          ? "bg-[#E62E2D] text-white"
                          : "text-white/80 hover:bg-white/15 hover:text-white"
                      }`}
                      aria-pressed={voiceReplyEnabled}
                      aria-label={
                        voiceReplyEnabled
                          ? "Turn off voice replies"
                          : "Turn on voice replies"
                      }
                      title="Toggle browser voice replies"
                    >
                      {voiceReplyEnabled ? (
                        <Volume2 className="h-4 w-4" />
                      ) : (
                        <VolumeX className="h-4 w-4" />
                      )}
                    </button>
                  ) : null}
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

              {/* Quad-Mode Pill Tabs: Chat | Voice | Video | Split */}
              <div
                className="mt-3 grid grid-cols-4 gap-1 rounded-full bg-white/10 p-1"
                role="tablist"
                aria-label="Assistant mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "chat"}
                  onClick={() => switchMode("chat")}
                  className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    mode === "chat"
                      ? "bg-white text-[#0D0A3B] shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <MessageSquare className="h-3 w-3" aria-hidden="true" />
                  Chat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "voice"}
                  onClick={() => switchMode("voice")}
                  className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    mode === "voice"
                      ? "bg-[#E62E2D] text-white shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <AudioLines className="h-3 w-3" aria-hidden="true" />
                  Voice
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "video"}
                  onClick={() => switchMode("video")}
                  className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    mode === "video"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <Video className="h-3 w-3" aria-hidden="true" />
                  Video
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "split"}
                  onClick={() => switchMode("split")}
                  className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    mode === "split"
                      ? "bg-gradient-to-r from-blue-600 to-[#E62E2D] text-white shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <PanelTop className="h-3 w-3" aria-hidden="true" />
                  Split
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

            {/* CHAT MODE & STACKED SPLIT MODE (Video-Top / Chat-Bottom) */}
            {mode === "chat" || mode === "split" ? (
              <>
                {mode === "split" ? (
                  <div className="shrink-0 border-b border-white/15 bg-[#0D0A3B] px-3 py-2 text-white">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/90">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            voiceStatus === "listening"
                              ? "bg-[#E62E2D] animate-pulse motion-reduce:animate-none"
                              : voiceStatus === "speaking"
                                ? "bg-emerald-400 animate-pulse motion-reduce:animate-none"
                                : "bg-white/60"
                          }`}
                        />
                        Sandesh Stage &middot; {statusLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStageCollapsed((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20"
                        aria-expanded={!stageCollapsed}
                      >
                        {stageCollapsed ? (
                          <>
                            <ChevronDown className="h-3 w-3" />
                            Show
                          </>
                        ) : (
                          <>
                            <ChevronUp className="h-3 w-3" />
                            Hide
                          </>
                        )}
                      </button>
                    </div>

                    {!stageCollapsed ? (
                      <div
                        className={`relative h-[132px] w-full overflow-hidden rounded-lg border transition-all ${
                          voiceStatus === "speaking"
                            ? "border-emerald-400/90"
                            : voiceStatus === "listening"
                              ? "border-[#E62E2D]"
                              : "border-white/15"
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
                            aria-label="Sandesh live avatar stage"
                          />
                        ) : (
                          <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(56,48,163,0.55),_rgba(13,10,59,0.96)_72%)] text-center">
                            <div className="relative flex h-16 w-16 items-center justify-center">
                              {!prefersReducedMotion ? (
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
                              ) : null}
                              <span className="relative z-10">
                                <SandeshMonogram size="md" />
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] font-bold text-white">
                              Sandesh &middot; AI Assistant
                            </p>
                          </div>
                        )}
                        <div className="absolute right-2 top-2 rounded-full border border-white/15 bg-[#0D0A3B]/80 px-2 py-0.5 font-mono text-[9px] font-semibold text-white/90 backdrop-blur-sm">
                          {formatCallDuration(callSeconds)}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <div
                  className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-surface-muted px-4 pb-4 pt-5"
                  aria-live="polite"
                >
                  {messages.map((msg) => {
                    const followUps = msg.relatedIds
                      ? getRelatedFaqsByIds(msg.relatedIds)
                      : [];

                    return (
                      <div key={msg.id} className="space-y-2">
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
                                Sensitive details automatically masked
                              </p>
                            ) : null}
                            {msg.href && msg.linkLabel ? (
                              <Link
                                href={msg.href}
                                onClick={() => setOpen(false)}
                                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#E62E2D] hover:underline"
                              >
                                {msg.linkLabel}
                                <ArrowRight className="h-3 w-3" />
                              </Link>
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
                      </div>
                    );
                  })}

                  {messages.length === 1 ? (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        Suggested questions
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestedFaqs.map((faq) => (
                          <button
                            key={faq.id}
                            type="button"
                            onClick={() => askFaq(faq)}
                            className="rounded-full border border-line-strong bg-white px-3 py-1.5 text-left text-xs font-medium text-[#0D0A3B] transition-colors hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0A3B]"
                          >
                            {faq.question}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div ref={endRef} />
                </div>

                {/* Dynamic related questions & input */}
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
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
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
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        Quick questions
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestedFaqs.slice(0, 4).map((faq) => (
                          <button
                            key={`chip-${faq.id}`}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => askFaq(faq)}
                            className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-[11px] font-medium text-[#0D0A3B] hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5"
                          >
                            {faq.category}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-1.5 p-3"
                    role="search"
                    aria-label="Search CLAAPS FAQs or ask Sandesh"
                  >
                    <div className="relative flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <label htmlFor="claaps-chat-input" className="sr-only">
                        Search related questions or type your message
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
                        placeholder={
                          isListeningChat
                            ? "Listening..."
                            : "Ask Sandesh or search FAQs..."
                        }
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
                        className="w-full rounded-control border border-line-strong bg-surface-muted py-2 pl-8 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-[#0D0A3B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D0A3B]/15"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleChatMicToggle}
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0A3B] ${
                        isListeningChat
                          ? "animate-pulse border-[#E62E2D] bg-[#E62E2D]/15 text-[#E62E2D]"
                          : "border-line-strong bg-surface-muted text-[#0D0A3B] hover:border-[#0D0A3B] hover:bg-[#0D0A3B]/5"
                      }`}
                      aria-pressed={isListeningChat}
                      aria-label={
                        isListeningChat ? "Stop voice input" : "Start voice input"
                      }
                      title="Browser Speech-to-Text"
                    >
                      {isListeningChat ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-[#E62E2D] text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D]"
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                  <p className="px-3 pb-2.5 text-[10px] text-ink-muted">
                    $0 local mode &bull; Emails, phones, cards &amp; API keys masked locally.
                  </p>
                </div>
              </>
            ) : mode === "voice" ? (
              /* VOICE MODE — Original CLAAPS Navy & Red Voice Orb UI */
              <div className="flex min-h-0 flex-1 flex-col justify-between bg-gradient-to-b from-[#0D0A3B] via-[#151053] to-[#0D0A3B] p-5 text-white">
                <div className="flex flex-col items-center text-center">
                  {/* Animated Voice Orb / Optional Local Video Avatar */}
                  <div className="relative mt-2 flex h-36 w-36 items-center justify-center">
                    {voiceStatus === "listening" || voiceStatus === "speaking" ? (
                      <>
                        <span
                          className={`claaps-orb-ring absolute inset-0 rounded-full ${
                            voiceStatus === "listening"
                              ? "bg-[#E62E2D]/40"
                              : "bg-blue-400/35"
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`claaps-orb-ring absolute inset-3 rounded-full ${
                            voiceStatus === "listening"
                              ? "bg-[#E62E2D]/35"
                              : "bg-indigo-300/30"
                          }`}
                          style={{ animationDelay: "0.45s" }}
                          aria-hidden="true"
                        />
                      </>
                    ) : null}

                    <div className="relative z-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-white/25 bg-gradient-to-br from-[#2B228F] via-[#1B1464] to-[#E62E2D] shadow-elevated">
                      {hasAvatarVideo ? (
                        <video
                          src="/video/sandesh-avatar.mp4"
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                          aria-label="Sandesh animated avatar"
                        />
                      ) : (
                        <span className="text-3xl font-extrabold leading-none tracking-tight text-white">
                          S
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Live status label */}
                  <p
                    className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white"
                    aria-live="polite"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        voiceStatus === "listening"
                          ? "bg-[#E62E2D] animate-pulse"
                          : voiceStatus === "speaking"
                            ? "bg-emerald-400 animate-pulse"
                            : voiceStatus === "muted"
                              ? "bg-amber-400"
                              : "bg-white/60"
                      }`}
                    />
                    {statusLabel}
                  </p>

                  {/* Audio waveform bars */}
                  <div
                    className="mt-4 flex h-8 items-center justify-center gap-1"
                    aria-hidden="true"
                  >
                    {WAVE_BAR_HEIGHTS.map((pct, i) => {
                      const active =
                        voiceStatus === "listening" || voiceStatus === "speaking";
                      return (
                        <span
                          key={i}
                          className={`w-1 rounded-full transition-opacity ${
                            active
                              ? "claaps-wave-bar bg-[#E62E2D]"
                              : "bg-white/25"
                          }`}
                          style={{
                            height: active ? `${pct}%` : "26%",
                            animationDelay: `${i * 0.09}s`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Compact Live Transcript Snippet */}
                <div className="my-3 max-h-[120px] space-y-2 overflow-y-auto rounded-xl border border-white/12 bg-white/5 p-3 text-xs backdrop-blur-sm">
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

                {/* Controls */}
                <div className="space-y-2.5">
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
                      onClick={handleStartVoiceChat}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E62E2D] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      Start Voice Chat
                    </button>
                  ) : (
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
                  )}
                  <p className="text-center text-[10px] text-white/60">
                    Browser SpeechRecognition &amp; speechSynthesis &bull; Zero paid APIs
                  </p>
                </div>
              </div>
            ) : (
              /* VIDEO PREVIEW MODE — Finished CLAAPS Visual Stage & Local HTML5 Video */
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
                      onClick={handleStartVoiceChat}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E62E2D] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      Start Video Call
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
            )}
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
