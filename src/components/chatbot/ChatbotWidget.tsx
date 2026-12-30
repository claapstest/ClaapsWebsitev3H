"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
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

export interface ChatbotWidgetProps {
  agentName?: string;
  hasAgentVideo?: boolean;
  hasSpeakingVideo?: boolean;
  hasAgentPortrait?: boolean;
  hasBlinkFrame?: boolean;
  videoSrc?: string;
  speakingVideoSrc?: string;
  portraitSrc?: string;
}

type VoiceStatus = "ready" | "listening" | "speaking";

type ExpressionKey =
  | "idle"
  | "smile"
  | "speak1"
  | "speak2"
  | "speak3"
  | "blink";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  href?: string;
  linkLabel?: string;
  showDemoAction?: boolean;
  isWelcome?: boolean;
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

const EXPRESSION_FRAMES: Record<ExpressionKey, string> = {
  idle: "/images/agent-portrait.jpg",
  smile: "/images/agent-smile-warm.jpg",
  speak1: "/images/agent-speaking-1.jpg",
  speak2: "/images/agent-speaking-2.jpg",
  speak3: "/images/agent-speaking-3.jpg",
  blink: "/images/agent-blink.jpg",
};

const KNOWN_INDIAN_MALE_NAMES = [
  "prabhat",
  "rishi",
  "mohan",
  "madhur",
  "arjun",
  "hemant",
  "ravi",
  "aditya",
  "nikhil",
  "suresh",
  "kiran",
  "vikram",
  "rohan",
  "male",
];

const KNOWN_FEMALE_NAMES = [
  "neerja",
  "heera",
  "veena",
  "lekha",
  "aditi",
  "kajal",
  "ananya",
  "swara",
  "kavya",
  "priya",
  "samantha",
  "zira",
  "susan",
  "hazel",
  "libby",
  "female",
];

const KNOWN_ENGLISH_MALE_NAMES = [
  "daniel",
  "george",
  "david",
  "mark",
  "guy",
  "andrew",
  "thomas",
  "brian",
  "james",
  "oliver",
  "ryan",
];

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

/**
 * Selects the best available Indian male voice in the user's browser
 * (zero-cost Web Speech API — prefers en-IN male voices like Microsoft Prabhat
 * or Apple Rishi, then other en-IN / hi-IN male voices).
 */
function pickIndianMaleVoice(): {
  voice: SpeechSynthesisVoice | null;
  isMale: boolean;
} {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: null, isMale: false };
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return { voice: null, isMale: false };

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  let bestIsMale = false;

  for (const voice of voices) {
    const lang = (voice.lang || "").toLowerCase();
    const name = (voice.name || "").toLowerCase();
    const isEnIn = lang === "en-in" || lang.startsWith("en-in");
    const isHiIn = lang === "hi-in" || lang.startsWith("hi-in");
    const isEn = lang.startsWith("en");
    const isKnownFemale = KNOWN_FEMALE_NAMES.some((f) => name.includes(f));
    const isKnownIndianMale = KNOWN_INDIAN_MALE_NAMES.some((m) =>
      name.includes(m)
    );
    const isKnownEnMale = KNOWN_ENGLISH_MALE_NAMES.some((m) =>
      name.includes(m)
    );

    let score = 0;
    let isMale = false;

    if (isEnIn && isKnownIndianMale && !isKnownFemale) {
      score = 120;
      isMale = true;
    } else if (isEnIn && !isKnownFemale) {
      score = 90;
      isMale = true;
    } else if (isHiIn && isKnownIndianMale && !isKnownFemale) {
      score = 70;
      isMale = true;
    } else if (isEnIn) {
      score = 50;
      isMale = false;
    } else if (isEn && isKnownEnMale && !isKnownFemale) {
      score = 35;
      isMale = true;
    } else if (isEn && !isKnownFemale) {
      score = 15;
      isMale = false;
    }

    if (name.includes("natural") || name.includes("online")) {
      score += 5;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
      bestIsMale = isMale;
    }
  }

  return { voice: bestVoice, isMale: bestIsMale };
}

function chooseExpressionForWord(word: string, step: number): ExpressionKey {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) {
    const cycle: ExpressionKey[] = ["speak1", "speak2", "speak3", "speak1"];
    return cycle[step % cycle.length];
  }
  if (/oo|ou|ow|oh|[ouw]/.test(clean.slice(0, 3))) {
    return "speak3";
  }
  if (/[a]/.test(clean.slice(0, 3))) {
    return "speak2";
  }
  if (/e|i|y|s|t/.test(clean.slice(0, 3))) {
    return "speak1";
  }
  const fallback: ExpressionKey[] = ["speak1", "speak2", "speak3"];
  return fallback[step % fallback.length];
}

function mapSpeechError(code?: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow mic permission in your browser's address bar, or type below.";
    case "audio-capture":
      return "No working microphone found. Check your audio input or type below.";
    case "no-speech":
      return "Didn't catch any speech. Tap Speak now to try again, or type below.";
    case "aborted":
      return "Voice input stopped. Tap Speak now when ready.";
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
  hasBlinkFrame = false,
  videoSrc = "/video/agent-loop.mp4",
  speakingVideoSrc = "/video/agent-speaking.mp4",
  portraitSrc = "/images/agent-portrait.jpg",
}: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [stageExpanded, setStageExpanded] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [idleVideoFailed, setIdleVideoFailed] = useState(false);
  const [speakingVideoFailed, setSpeakingVideoFailed] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(!hasAgentPortrait);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [expression, setExpression] = useState<ExpressionKey>("smile");
  const [isTyping, setIsTyping] = useState(false);

  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "bot",
      text: `Hi! I’m ${agentName}, your CLAAPS AI Assistant. Ask about AI calling agents, chatbots, RAG knowledge search, workflow automation, or booking a demo.`,
      showDemoAction: true,
      isWelcome: true,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const idleVideoRef = useRef<HTMLVideoElement>(null);
  const speakingVideoRef = useRef<HTMLVideoElement>(null);
  const speakCadenceRef = useRef<number | null>(null);
  const speakStepRef = useRef(0);
  const audioEnabledRef = useRef(audioEnabled);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  audioEnabledRef.current = audioEnabled;

  // Preload all pixel-locked photorealistic expression frames once on open
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const keys: ExpressionKey[] = hasBlinkFrame
      ? ["idle", "smile", "speak1", "speak2", "speak3", "blink"]
      : ["idle", "smile", "speak1", "speak2", "speak3"];
    for (const key of keys) {
      const img = new Image();
      img.src = EXPRESSION_FRAMES[key];
    }
    // Warm up browser voices list for Indian male voice selection
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, [open, hasBlinkFrame]);

  // Natural idle expressions: warm smile when paused + subtle periodic blinks
  useEffect(() => {
    if (!open || prefersReducedMotion || voiceStatus === "speaking") {
      if (voiceStatus !== "speaking") {
        setExpression("smile");
      }
      return;
    }

    let blinkTimeout: number | undefined;
    let smileToggle = true;

    const scheduleIdleCycle = () => {
      const waitMs = 3400 + Math.random() * 2400;
      blinkTimeout = window.setTimeout(() => {
        if (hasBlinkFrame) {
          setExpression("blink");
          blinkTimeout = window.setTimeout(() => {
            smileToggle = !smileToggle;
            setExpression(smileToggle ? "smile" : "idle");
            scheduleIdleCycle();
          }, 140);
        } else {
          smileToggle = !smileToggle;
          setExpression(smileToggle ? "smile" : "idle");
          scheduleIdleCycle();
        }
      }, waitMs);
    };

    setExpression("smile");
    scheduleIdleCycle();

    return () => {
      if (blinkTimeout !== undefined) window.clearTimeout(blinkTimeout);
    };
  }, [open, voiceStatus, hasBlinkFrame, prefersReducedMotion]);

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
    const idleVid = idleVideoRef.current;
    const speakVid = speakingVideoRef.current;
    if (!stageExpanded || !open) return;

    if (prefersReducedMotion) {
      idleVid?.pause();
      speakVid?.pause();
      return;
    }

    idleVid?.play().catch(() => {});
    if (voiceStatus === "speaking") {
      speakVid?.play().catch(() => {});
    } else {
      speakVid?.pause();
    }
  }, [stageExpanded, open, voiceStatus, prefersReducedMotion]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else {
      stopSpeechAndMic();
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
      stopSpeechAndMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearSpeakCadence() {
    if (speakCadenceRef.current !== null) {
      window.clearInterval(speakCadenceRef.current);
      speakCadenceRef.current = null;
    }
  }

  function startSpeakCadence() {
    clearSpeakCadence();
    if (prefersReducedMotion) return;
    const sequence: ExpressionKey[] = [
      "speak1",
      "speak2",
      "speak3",
      "speak1",
      "speak2",
      "smile",
      "speak3",
      "speak1",
    ];
    speakCadenceRef.current = window.setInterval(() => {
      speakStepRef.current += 1;
      setExpression(sequence[speakStepRef.current % sequence.length]);
    }, 185);
  }

  function stopSpeechAndMic() {
    clearSpeakCadence();
    setMicActive(false);
    setMicError(null);
    setVoiceStatus("ready");
    setExpression("smile");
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

  function speakText(text: string) {
    if (!audioEnabledRef.current) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      clearSpeakCadence();

      const utterance = new SpeechSynthesisUtterance(text);
      const { voice, isMale } = pickIndianMaleVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || "en-IN";
      } else {
        utterance.lang = "en-IN";
      }
      utterance.rate = 0.96;
      utterance.pitch = isMale ? 0.97 : 0.88;

      utterance.onstart = () => {
        setVoiceStatus("speaking");
        setExpression(prefersReducedMotion ? "idle" : "speak1");
        startSpeakCadence();
      };

      utterance.onboundary = (event) => {
        if (prefersReducedMotion) return;
        const snippet = text.slice(event.charIndex, event.charIndex + 8);
        speakStepRef.current += 1;
        setExpression(chooseExpressionForWord(snippet, speakStepRef.current));
      };

      utterance.onend = () => {
        clearSpeakCadence();
        setVoiceStatus("ready");
        setExpression("smile");
      };

      utterance.onerror = () => {
        clearSpeakCadence();
        setVoiceStatus("ready");
        setExpression("smile");
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      clearSpeakCadence();
      setVoiceStatus("ready");
      setExpression("smile");
    }
  }

  function handleToggleAudio() {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioEnabledRef.current = next;
      if (!next) {
        clearSpeakCadence();
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        setVoiceStatus("ready");
        setExpression("smile");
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
      setVoiceStatus("ready");
      setExpression("smile");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        "Voice input isn't supported in this browser. Try Chrome or Edge, or type below."
      );
      return;
    }

    // Stop any previous speech/recognition cleanly before requesting mic
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    clearSpeakCadence();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setMicError(null);
    setAudioEnabled(true);
    audioEnabledRef.current = true;

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const errName = err instanceof Error ? err.name : "";
        if (
          errName === "NotAllowedError" ||
          errName === "PermissionDeniedError"
        ) {
          setMicError(
            "Microphone access is blocked. Allow mic permission in your browser's address bar, or type below."
          );
        } else if (
          errName === "NotFoundError" ||
          errName === "DevicesNotFoundError"
        ) {
          setMicError(
            "No working microphone found. Check your audio input or type below."
          );
        } else {
          setMicError(
            "Unable to access microphone. Please check permissions or type below."
          );
        }
        setMicActive(false);
        setVoiceStatus("ready");
        setExpression("smile");
        return;
      }
    }

    try {
      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        setMicActive(false);
        recognitionRef.current = null;
        setVoiceStatus("ready");
        setExpression("smile");
        if (transcript) {
          sendFreeText(transcript);
        }
      };

      recognition.onerror = (event) => {
        setMicActive(false);
        recognitionRef.current = null;
        setMicError(mapSpeechError(event?.error));
        setVoiceStatus("ready");
        setExpression("smile");
      };

      recognition.onend = () => {
        setMicActive(false);
        recognitionRef.current = null;
        setVoiceStatus((prev) => (prev === "listening" ? "ready" : prev));
      };

      recognitionRef.current = recognition;
      setMicActive(true);
      setVoiceStatus("listening");
      setExpression("smile");
      recognition.start();
    } catch {
      setMicActive(false);
      recognitionRef.current = null;
      setMicError("Unable to start microphone. You can continue typing below.");
      setVoiceStatus("ready");
      setExpression("smile");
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
    const delay = prefersReducedMotion ? 0 : 200;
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
    if (
      showTypingMatches &&
      activeIndex >= 0 &&
      relatedSuggestions[activeIndex]
    ) {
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
  const frameKeys: ExpressionKey[] = hasBlinkFrame
    ? ["idle", "smile", "speak1", "speak2", "speak3", "blink"]
    : ["idle", "smile", "speak1", "speak2", "speak3"];

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open ? (
          <motion.section
            id="claaps-chatbot-dialog"
            role="dialog"
            aria-modal="false"
            aria-label={`${agentName} — AI Assistant`}
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: prefersReducedMotion ? 0 : 12,
              scale: prefersReducedMotion ? 1 : 0.97,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.22,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-auto flex h-[600px] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-14px_rgba(13,10,59,0.28)]"
          >
            {/* 1. CLEAN LIGHT HEADER (Freshworks-style) */}
            <header className="flex shrink-0 items-start justify-between gap-2 px-4 pb-3 pt-4">
              <div className="min-w-0">
                <p className="truncate text-[17px] font-bold leading-tight text-[#0F172A]">
                  {agentName}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  AI Assistant
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200/80 bg-white p-0.5 shadow-sm">
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  aria-pressed={audioEnabled}
                  aria-label={audioEnabled ? "Mute voice replies" : "Unmute voice replies"}
                  title={audioEnabled ? "Indian voice on" : "Voice muted"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]"
                >
                  {audioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setStageExpanded((prev) => !prev)}
                  aria-expanded={stageExpanded}
                  aria-label={stageExpanded ? "Minimize video" : "Expand video"}
                  title={stageExpanded ? "Minimize video" : "Expand video"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]"
                >
                  {stageExpanded ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    toggleButtonRef.current?.focus();
                  }}
                  aria-label={`Close ${agentName}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* 2. CLEAN VIDEO / EXPRESSION STAGE (No call toolbar covering face) */}
            {stageExpanded ? (
              <div className="shrink-0 px-4">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                  {!portraitFailed ? (
                    frameKeys.map((key) => {
                      const src =
                        key === "idle" ? portraitSrc : EXPRESSION_FRAMES[key];
                      const active = key === expression;
                      return (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          key={key}
                          src={src}
                          alt={
                            active
                              ? `${agentName}, CLAAPS AI Assistant`
                              : ""
                          }
                          aria-hidden={!active}
                          onError={
                            key === "idle"
                              ? () => setPortraitFailed(true)
                              : undefined
                          }
                          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-100 ${
                            active ? "opacity-100" : "opacity-0"
                          }`}
                        />
                      );
                    })
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-200">
                      <User className="h-10 w-10 text-slate-500" />
                    </div>
                  )}

                  {/* Optional pre-rendered MP4 video cross-fade if dropped in public/video/ */}
                  {hasAgentVideo && !idleVideoFailed ? (
                    <video
                      ref={idleVideoRef}
                      src={videoSrc}
                      autoPlay={!prefersReducedMotion}
                      muted
                      loop
                      playsInline
                      onError={() => setIdleVideoFailed(true)}
                      className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${
                        voiceStatus === "speaking" &&
                        hasSpeakingVideo &&
                        !speakingVideoFailed
                          ? "opacity-0"
                          : "opacity-100"
                      }`}
                      aria-label={`${agentName} video`}
                    />
                  ) : null}

                  {hasSpeakingVideo && !speakingVideoFailed ? (
                    <video
                      ref={speakingVideoRef}
                      src={speakingVideoSrc}
                      preload="auto"
                      muted
                      loop
                      playsInline
                      onError={() => setSpeakingVideoFailed(true)}
                      className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${
                        voiceStatus === "speaking" ? "opacity-100" : "opacity-0"
                      }`}
                      aria-label={`${agentName} speaking video`}
                    />
                  ) : null}

                  {/* Single sleek Freshworks-style bottom pill */}
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    aria-pressed={micActive}
                    className={`absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      micActive
                        ? "bg-[#E62E2D]/95 hover:bg-[#c4201f]"
                        : "bg-[#111827]/85 hover:bg-[#111827]"
                    }`}
                  >
                    {micActive ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Listening...
                      </>
                    ) : voiceStatus === "speaking" ? (
                      <>
                        <span
                          className="inline-flex h-3 items-center gap-0.5"
                          aria-hidden="true"
                        >
                          <span className="claaps-wave-bar h-2 w-0.5 rounded-full bg-white" />
                          <span
                            className="claaps-wave-bar h-3 w-0.5 rounded-full bg-white"
                            style={{ animationDelay: "0.15s" }}
                          />
                          <span
                            className="claaps-wave-bar h-2 w-0.5 rounded-full bg-white"
                            style={{ animationDelay: "0.3s" }}
                          />
                        </span>
                        Speaking...
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        Speak now
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Compact floating pill when collapsed (matches Freshworks screenshot 3) */
              <div className="flex shrink-0 justify-center px-4 pb-2">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-4 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setStageExpanded(true)}
                    aria-label={`Show ${agentName} video`}
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={EXPRESSION_FRAMES[expression]}
                      alt=""
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] transition-colors hover:text-[#E62E2D] focus:outline-none"
                  >
                    <Mic
                      className={`h-4 w-4 ${
                        micActive ? "text-[#E62E2D]" : "text-slate-700"
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {micActive ? "Listening..." : `Speak with ${agentName}`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Inline mic notice */}
            {micError ? (
              <div
                role="status"
                className="mx-4 mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900"
              >
                <span className="leading-snug">{micError}</span>
                <button
                  type="button"
                  onClick={() => setMicError(null)}
                  className="shrink-0 font-semibold text-amber-700 hover:text-amber-900"
                  aria-label="Dismiss notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* 3. CLEAN WHITE CHAT THREAD */}
            <div
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
              aria-live="polite"
            >
              {messages.map((msg) => {
                const followUps = msg.relatedIds
                  ? getRelatedFaqsByIds(msg.relatedIds)
                  : [];

                return (
                  <motion.div
                    key={msg.id}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.18,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="space-y-2"
                  >
                    {msg.role === "user" ? (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-slate-100 px-3.5 py-2 text-sm leading-relaxed text-[#0F172A]">
                          <p>{msg.text}</p>
                          {msg.redacted ? (
                            <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
                              <ShieldAlert className="h-3 w-3 shrink-0 text-[#E62E2D]" />
                              Sensitive details masked locally
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5 text-sm leading-relaxed text-[#1E293B]">
                        <p>{msg.text}</p>

                        {msg.isWelcome ? (
                          <Link
                            href="/contact"
                            onClick={() => setOpen(false)}
                            className="flex w-full items-center justify-center rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B1464]"
                          >
                            Book a demo
                          </Link>
                        ) : msg.showDemoAction ||
                          (msg.href && msg.linkLabel) ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {msg.showDemoAction ? (
                              <Link
                                href="/contact"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B1464]"
                              >
                                Book a demo
                              </Link>
                            ) : null}
                            {msg.href &&
                            msg.linkLabel &&
                            msg.href !== "/contact" ? (
                              <Link
                                href={msg.href}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B1464] hover:text-[#E62E2D] hover:underline"
                              >
                                {msg.linkLabel}
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    )}

                    {msg.role === "bot" && followUps.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {followUps.map((rel) => (
                          <button
                            key={`${msg.id}-${rel.id}`}
                            type="button"
                            onClick={() => askFaq(rel)}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 transition-colors hover:border-[#1B1464] hover:text-[#1B1464]"
                          >
                            {rel.question}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </motion.div>
                );
              })}

              {isTyping ? (
                <div className="inline-flex items-center gap-1 py-1 text-xs text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none" />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none"
                    style={{ animationDelay: "0.15s" }}
                  />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce motion-reduce:animate-none"
                    style={{ animationDelay: "0.3s" }}
                  />
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            {/* 4. CLEAN COMPOSER (Matches Freshworks Screenshots 2 & 3) */}
            <div className="shrink-0 bg-white px-4 pb-3 pt-1">
              {showTypingMatches ? (
                <div className="mb-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                  <ul
                    id={listboxId}
                    role="listbox"
                    aria-label="Related FAQ questions"
                    className="space-y-0.5"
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
                                : "text-slate-800 hover:bg-white"
                            }`}
                          >
                            <span className="font-medium leading-snug">
                              {faq.question}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : "bg-slate-200/70 text-slate-600"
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
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {suggestedFaqs.slice(0, 3).map((faq) => (
                    <button
                      key={`chip-${faq.id}`}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => askFaq(faq)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:border-[#1B1464] hover:text-[#1B1464]"
                    >
                      {faq.category}
                    </button>
                  ))}
                </div>
              ) : null}

              <form
                onSubmit={handleSubmit}
                role="search"
                aria-label={`Ask ${agentName}`}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 shadow-sm transition-colors focus-within:border-[#0F172A] focus-within:ring-1 focus-within:ring-[#0F172A]"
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
                  className="min-w-0 flex-1 bg-transparent py-1 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleToggleMic}
                  aria-pressed={micActive}
                  aria-label={
                    micActive ? "Stop voice input" : "Speak a question"
                  }
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464] ${
                    micActive
                      ? "bg-[#E62E2D]/10 text-[#E62E2D]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {micActive ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="submit"
                  aria-label="Send message"
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464] ${
                    input.trim().length > 0
                      ? "bg-[#111827] text-white hover:bg-[#1B1464]"
                      : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  }`}
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-2 text-center text-[10px] leading-snug text-slate-500">
                $0 local mode &bull; Indian male voice &bull; PII masked locally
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
        initial={
          prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.95 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.015 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.24,
          ease: [0.16, 1, 0.3, 1],
        }}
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
