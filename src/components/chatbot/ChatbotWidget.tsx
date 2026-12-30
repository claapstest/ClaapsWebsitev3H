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
  getSuggestedFaqs,
  matchChatbotReply,
} from "@/content/chatbotFaq";
import { redactPii } from "@/lib/redactPii";
import type { ChatbotFaqItem } from "@/types/solution";
import {
  SandeshAvatarStage,
  type SandeshExpressionKey,
} from "./SandeshAvatarStage";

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

type ExpressionKey = SandeshExpressionKey;

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  audioKey?: string;
  streamingText?: string;
  isStreaming?: boolean;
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
  speak4: "/images/agent-speaking-4.jpg",
  speak5: "/images/agent-speaking-5.jpg",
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
    const cycle: ExpressionKey[] = ["speak1", "speak2", "speak3", "speak4", "speak5"];
    return cycle[step % cycle.length];
  }
  if (/oo|ou|ow|oh|[ouw]/.test(clean.slice(0, 3))) {
    return "speak3";
  }
  if (/ee|ss|sh|ch|th|z/.test(clean.slice(0, 3))) {
    return "speak4";
  }
  if (/[a]/.test(clean.slice(0, 3))) {
    return step % 2 === 0 ? "speak2" : "speak5";
  }
  if (/e|i|y|s|t/.test(clean.slice(0, 3))) {
    return "speak1";
  }
  const fallback: ExpressionKey[] = ["speak1", "speak2", "speak3", "speak4", "speak5"];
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
  const [portraitFailed] = useState(!hasAgentPortrait);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("ready");
  const [isTyping, setIsTyping] = useState(false);

  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "bot",
      audioKey: "welcome",
      text: `Hi! I’m ${agentName}, your CLAAPS AI Assistant. Ask about AI calling agents, chatbots, RAG knowledge search, workflow automation, or booking a demo.`,
      showDemoAction: true,
      isWelcome: true,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const idleVideoRef = useRef<HTMLVideoElement>(null);
  const speakingVideoRef = useRef<HTMLVideoElement>(null);
  const queuedPhonemeRef = useRef<SandeshExpressionKey | null>(null);
  const speakStepRef = useRef(0);
  const speechIdRef = useRef(0);
  const speakFallbackTimerRef = useRef<number | null>(null);
  const speakKeepAliveRef = useRef<number | null>(null);
  const speakStartDelayRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioSourceConnectedRef = useRef(false);
  const audioLipRafRef = useRef<number | null>(null);
  const audioEnabledRef = useRef(audioEnabled);
  const endRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const thinkingTimerRef = useRef<number | null>(null);
  const streamRafRef = useRef<number | null>(null);
  const scrollSettleRafRef = useRef<number | null>(null);
  const userScrolledUpRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  audioEnabledRef.current = audioEnabled;

  // Warm up browser voices list for Indian male voice selection
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, [open]);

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
    if (!open) return;
    const el = chatScrollRef.current;
    if (!el) return;
    // Let the 60fps streaming loop handle scrolling during active token stream
    const hasStreaming = messages.some((m) => m.isStreaming);
    if (hasStreaming) return;
    if (userScrolledUpRef.current && !isTyping) return;
    const behavior = prefersReducedMotion ? "auto" : "smooth";
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, [messages, isTyping, open, prefersReducedMotion]);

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
      clearStreamTimers(true);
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
      clearStreamTimers(false);
      stopSpeechAndMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearStreamTimers(snapMessages: boolean) {
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    if (streamRafRef.current !== null) {
      window.cancelAnimationFrame(streamRafRef.current);
      streamRafRef.current = null;
    }
    if (scrollSettleRafRef.current !== null) {
      window.cancelAnimationFrame(scrollSettleRafRef.current);
      scrollSettleRafRef.current = null;
    }
    if (snapMessages) {
      setIsTyping(false);
      setMessages((prev) =>
        prev.some((m) => m.isStreaming)
          ? prev.map((m) =>
              m.isStreaming
                ? { ...m, isStreaming: false, streamingText: undefined }
                : m
            )
          : prev
      );
    }
  }

  function clearSpeechTimers() {
    if (speakStartDelayRef.current !== null) {
      window.clearTimeout(speakStartDelayRef.current);
      speakStartDelayRef.current = null;
    }
    if (speakFallbackTimerRef.current !== null) {
      window.clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = null;
    }
    if (speakKeepAliveRef.current !== null) {
      window.clearInterval(speakKeepAliveRef.current);
      speakKeepAliveRef.current = null;
    }
    if (audioLipRafRef.current !== null) {
      window.cancelAnimationFrame(audioLipRafRef.current);
      audioLipRafRef.current = null;
    }
  }

  function stopAudioElement() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  function stopSpeechAndMic() {
    speechIdRef.current += 1;
    clearSpeechTimers();
    stopAudioElement();
    queuedPhonemeRef.current = null;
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

  function toShortSpokenOverview(text: string): string {
    const clean = text.replace(/\s+/g, " ").trim();
    const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean;
    if (firstSentence.length <= 145) return firstSentence;
    return `${firstSentence.slice(0, 140).replace(/\s+\S*$/, "")}.`;
  }

  function speakWithBrowserSynthesis(text: string, myId: number) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceStatus("ready");
      return;
    }

    const spokenText = toShortSpokenOverview(text);
    const wordCount = Math.max(1, spokenText.trim().split(/\s+/).length);
    const estDurationMs = Math.max(2200, wordCount * 460);
    const maxDeadline = Date.now() + estDurationMs + 8000;

    const scheduleSpeechCheck = (delayMs: number) => {
      speakFallbackTimerRef.current = window.setTimeout(() => {
        if (speechIdRef.current !== myId) return;
        const synth = window.speechSynthesis;
        if ((synth.speaking || synth.pending) && Date.now() < maxDeadline) {
          scheduleSpeechCheck(400);
          return;
        }
        clearSpeechTimers();
        queuedPhonemeRef.current = null;
        setVoiceStatus("ready");
      }, delayMs);
    };

    scheduleSpeechCheck(estDurationMs);

    try {
      window.speechSynthesis.cancel();

      speakStartDelayRef.current = window.setTimeout(() => {
        if (speechIdRef.current !== myId) return;

        const utterance = new SpeechSynthesisUtterance(spokenText);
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
          if (speechIdRef.current !== myId) return;
          setVoiceStatus("speaking");
        };

        utterance.onboundary = (event) => {
          if (speechIdRef.current !== myId || prefersReducedMotion) return;
          const snippet = spokenText.slice(event.charIndex, event.charIndex + 8);
          speakStepRef.current += 1;
          queuedPhonemeRef.current = chooseExpressionForWord(
            snippet,
            speakStepRef.current
          );
        };

        const finish = () => {
          if (speechIdRef.current !== myId) return;
          clearSpeechTimers();
          queuedPhonemeRef.current = null;
          setVoiceStatus("ready");
        };

        utterance.onend = finish;
        utterance.onerror = (event) => {
          if (speechIdRef.current !== myId) return;
          if (
            event?.error === "interrupted" &&
            (window.speechSynthesis.speaking || window.speechSynthesis.pending)
          ) {
            return;
          }
          finish();
        };

        window.speechSynthesis.speak(utterance);

        speakKeepAliveRef.current = window.setInterval(() => {
          if (speechIdRef.current !== myId) {
            clearSpeechTimers();
            return;
          }
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        }, 4000);
      }, 45);
    } catch {
      clearSpeechTimers();
      queuedPhonemeRef.current = null;
      setVoiceStatus("ready");
    }
  }

  function startAudioLipSync(myId: number) {
    if (prefersReducedMotion) return;
    const analyser = analyserRef.current;
    if (!analyser) return;

    const samples = new Uint8Array(analyser.fftSize);
    let lastUpdate = 0;

    const tick = (now: number) => {
      if (speechIdRef.current !== myId) {
        audioLipRafRef.current = null;
        return;
      }
      if (now - lastUpdate >= 95) {
        lastUpdate = now;
        analyser.getByteTimeDomainData(samples);
        let sumSq = 0;
        for (let i = 0; i < samples.length; i += 1) {
          const v = (samples[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / samples.length);
        speakStepRef.current += 1;

        if (rms < 0.022) {
          queuedPhonemeRef.current = speakStepRef.current % 3 === 0 ? "smile" : "idle";
        } else if (rms < 0.068) {
          queuedPhonemeRef.current = speakStepRef.current % 2 === 0 ? "speak1" : "speak4";
        } else {
          const openFrames: ExpressionKey[] = ["speak2", "speak3", "speak5"];
          queuedPhonemeRef.current = openFrames[speakStepRef.current % openFrames.length];
        }
      }
      audioLipRafRef.current = window.requestAnimationFrame(tick);
    };

    audioLipRafRef.current = window.requestAnimationFrame(tick);
  }

  function speakText(text: string, audioKey?: string) {
    if (!audioEnabledRef.current || typeof window === "undefined") return;

    const myId = speechIdRef.current + 1;
    speechIdRef.current = myId;
    clearSpeechTimers();
    stopAudioElement();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    queuedPhonemeRef.current = null;

    // Prefer studio-quality pre-generated Indian male neural voice (en-IN-PrabhatNeural)
    if (audioKey) {
      try {
        if (!audioRef.current) {
          const el = new Audio();
          el.preload = "none";
          audioRef.current = el;
        }
        const audio = audioRef.current;

        if (!audioSourceConnectedRef.current && "AudioContext" in window) {
          try {
            const ctx = new window.AudioContext();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            const source = ctx.createMediaElementSource(audio);
            source.connect(analyser);
            analyser.connect(ctx.destination);
            audioCtxRef.current = ctx;
            analyserRef.current = analyser;
            audioSourceConnectedRef.current = true;
          } catch {
            // Audio still plays cleanly without waveform analyser
          }
        }

        const finishAudio = () => {
          if (speechIdRef.current !== myId) return;
          clearSpeechTimers();
          queuedPhonemeRef.current = null;
          setVoiceStatus("ready");
        };

        audio.onplay = () => {
          if (speechIdRef.current !== myId) return;
          setVoiceStatus("speaking");
          startAudioLipSync(myId);
        };
        audio.onended = finishAudio;
        audio.onerror = () => {
          if (speechIdRef.current !== myId) return;
          // Missing/unplayable static clip: fall back cleanly to browser TTS
          speakWithBrowserSynthesis(text, myId);
        };

        audio.src = `/audio/kb/${audioKey}.mp3`;
        audio.load();
        if (audioCtxRef.current?.state === "suspended") {
          audioCtxRef.current.resume().catch(() => {});
        }
        setVoiceStatus("speaking");
        audio.play().catch((err) => {
          if (speechIdRef.current !== myId) return;
          if (err && typeof err === "object" && "name" in err && err.name === "NotAllowedError") {
            finishAudio();
            return;
          }
          speakWithBrowserSynthesis(text, myId);
        });
        return;
      } catch {
        // Fall through to browser speech synthesis
      }
    }

    setVoiceStatus("speaking");
    speakWithBrowserSynthesis(text, myId);
  }

  function handleToggleAudio() {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioEnabledRef.current = next;
      if (!next) {
        speechIdRef.current += 1;
        clearSpeechTimers();
        stopAudioElement();
        queuedPhonemeRef.current = null;
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        setVoiceStatus("ready");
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
    speechIdRef.current += 1;
    clearSpeechTimers();
    stopAudioElement();
    queuedPhonemeRef.current = null;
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
        if (transcript) {
          sendFreeText(transcript);
        }
      };

      recognition.onerror = (event) => {
        setMicActive(false);
        recognitionRef.current = null;
        setMicError(mapSpeechError(event?.error));
        setVoiceStatus("ready");
      };

      recognition.onend = () => {
        setMicActive(false);
        recognitionRef.current = null;
        setVoiceStatus((prev) => (prev === "listening" ? "ready" : prev));
      };

      recognitionRef.current = recognition;
      setMicActive(true);
      setVoiceStatus("listening");
      recognition.start();
    } catch {
      setMicActive(false);
      recognitionRef.current = null;
      setMicError("Unable to start microphone. You can continue typing below.");
      setVoiceStatus("ready");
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

  function handleChatScroll() {
    const el = chatScrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distFromBottom > 48;
  }

  function appendBotReply(botMsg: ChatMessage) {
    clearStreamTimers(true);
    userScrolledUpRef.current = false;
    setIsTyping(true);

    const thinkDelay = prefersReducedMotion ? 0 : 480;
    thinkingTimerRef.current = window.setTimeout(() => {
      thinkingTimerRef.current = null;
      setIsTyping(false);

      if (prefersReducedMotion) {
        setMessages((prev) => [...prev, botMsg]);
        speakText(botMsg.text, botMsg.audioKey);
        return;
      }

      const fullText = botMsg.text;
      // Smooth 60fps AI streaming cadence (~80 chars/sec, capped so long answers feel crisp)
      const streamDurationMs = Math.min(
        4200,
        Math.max(750, (fullText.length / 80) * 1000)
      );

      setMessages((prev) => [
        ...prev,
        { ...botMsg, isStreaming: true, streamingText: "" },
      ]);
      speakText(fullText, botMsg.audioKey);

      let startTime: number | null = null;
      let lastLen = 0;

      const step = (now: number) => {
        if (startTime === null) startTime = now;
        const progress = Math.min(1, (now - startTime) / streamDurationMs);
        // Subtle ease-out curve starts brisk and finishes naturally
        const eased = 1 - Math.pow(1 - progress, 1.35);
        const nextLen = Math.min(
          fullText.length,
          Math.max(1, Math.round(eased * fullText.length))
        );

        if (nextLen !== lastLen) {
          lastLen = nextLen;
          const partial = fullText.slice(0, nextLen);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsg.id
                ? { ...m, streamingText: partial, isStreaming: progress < 1 }
                : m
            )
          );
        }

        // Synchronized 60fps eased auto-scroll following the live reply edge
        const el = chatScrollRef.current;
        if (el && !userScrolledUpRef.current) {
          const target = Math.max(0, el.scrollHeight - el.clientHeight);
          const diff = target - el.scrollTop;
          if (diff > 0.5) {
            el.scrollTop += diff < 1.5 ? diff : diff * 0.22;
          }
        }

        if (progress < 1) {
          streamRafRef.current = window.requestAnimationFrame(step);
        } else {
          streamRafRef.current = null;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsg.id
                ? { ...m, isStreaming: false, streamingText: undefined }
                : m
            )
          );

          // Settle scroll smoothly over ~180ms once action links fade in
          const settleStart = performance.now();
          const settle = (t: number) => {
            const sEl = chatScrollRef.current;
            if (!sEl || userScrolledUpRef.current || t - settleStart > 320) {
              scrollSettleRafRef.current = null;
              return;
            }
            const target = Math.max(0, sEl.scrollHeight - sEl.clientHeight);
            const diff = target - sEl.scrollTop;
            if (diff > 0.5) {
              sEl.scrollTop += diff < 1.5 ? diff : diff * 0.25;
              scrollSettleRafRef.current = window.requestAnimationFrame(settle);
            } else {
              scrollSettleRafRef.current = null;
            }
          };
          scrollSettleRafRef.current = window.requestAnimationFrame(settle);
        }
      };

      streamRafRef.current = window.requestAnimationFrame(step);
    }, thinkDelay);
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
      audioKey: faq.id,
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
          audioKey: match.id,
          href: match.followUpHref,
          linkLabel: match.followUpLabel,
          showDemoAction: shouldOfferDemoButton(match),
          relatedIds: match.relatedIds,
        }
      : {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          text: "I don’t have that detail in the CLAAPS website knowledge base yet. You can book a demo or email info@claaps.com through our Contact page.",
          audioKey: "fallback",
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
            className="pointer-events-auto flex h-[calc(100dvh-var(--header-height)-4.75rem)] max-h-[760px] min-h-[380px] w-[calc(100vw-2rem)] max-w-[368px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-14px_rgba(13,10,59,0.48)] ring-1 ring-[#1B1464]/15 sm:h-[calc(100dvh-var(--header-height)-5.25rem)]"
          >
            <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-gradient-to-r from-[#FEF2F2] via-white to-[#EEF2FF]">
            {/* 1. RED (LEFT) → BLUE (RIGHT) CLAAPS GRADIENT HEADER */}
            <header
              className="relative flex shrink-0 items-center justify-between gap-2 overflow-hidden px-3.5 py-2 text-white"
              style={{
                background:
                  "linear-gradient(100deg, #E62E2D 0%, #9E1E4A 28%, #1B1464 62%, #0D0A3B 100%)",
              }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[15px] font-bold leading-tight text-white">
                    {agentName}
                  </p>
                  <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/95">
                    AI
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-white/75">
                  AI Assistant
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-white/20 bg-white/10 p-0.5 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  aria-pressed={audioEnabled}
                  aria-label={audioEnabled ? "Mute voice replies" : "Unmute voice replies"}
                  title={audioEnabled ? "Indian voice on" : "Voice muted"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* 2. FULL-BLEED VIDEO / EXPRESSION STAGE (Fills entire rectangular width) */}
            {stageExpanded ? (
              <div className="relative h-[190px] w-full shrink-0 overflow-hidden border-b border-[#1B1464]/15 bg-[#1E1B24]">
                <div className="relative h-full w-full overflow-hidden">
                  {!portraitFailed ? (
                    <SandeshAvatarStage
                      isSpeaking={voiceStatus === "speaking"}
                      isListening={micActive}
                      hasBlinkFrame={hasBlinkFrame}
                      portraitSrc={portraitSrc}
                      queuedPhonemeRef={queuedPhonemeRef}
                      prefersReducedMotion={Boolean(prefersReducedMotion)}
                      alt={`${agentName}, CLAAPS AI Assistant`}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
                      <User className="h-10 w-10 text-slate-400" />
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

                  {/* Single sleek Freshworks-style bottom pill (solid blue, same color on hover) */}
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    aria-pressed={micActive}
                    className={`absolute bottom-2.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/25 transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      micActive
                        ? "bg-[#E62E2D] hover:bg-[#E62E2D] active:bg-[#E62E2D]"
                        : "bg-[#1B1464] hover:bg-[#1B1464] active:bg-[#1B1464]"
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
              <div className="flex shrink-0 justify-center bg-gradient-to-r from-[#FEF2F2]/70 via-transparent to-[#EEF2FF]/70 px-4 pb-2 pt-3">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[#1B1464]/20 bg-white py-1.5 pl-1.5 pr-4 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setStageExpanded(true)}
                    aria-label={`Show ${agentName} video`}
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={EXPRESSION_FRAMES.smile}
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

            {/* 3. CHAT THREAD (Red-blue soft gradient tint + 60fps AI streaming) */}
            <div
              ref={chatScrollRef}
              onScroll={handleChatScroll}
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-2.5"
              aria-live="polite"
            >
              {messages.map((msg) => {
                const shownText = msg.isStreaming
                  ? msg.streamingText ?? ""
                  : msg.text;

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
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-r from-[#E62E2D] to-[#1B1464] px-3.5 py-2 text-sm leading-relaxed text-white shadow-sm">
                          <p>{msg.text}</p>
                          {msg.redacted ? (
                            <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-white/85">
                              <ShieldAlert className="h-3 w-3 shrink-0 text-white" />
                              Sensitive details masked locally
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-[13.5px] leading-relaxed text-[#0F172A]">
                        <p>
                          {shownText}
                          {msg.isStreaming ? (
                            <span
                              aria-hidden="true"
                              className="ml-0.5 inline-block h-[14px] w-[2px] translate-y-[2px] rounded-full bg-gradient-to-b from-[#E62E2D] to-[#1B1464] animate-pulse"
                            />
                          ) : null}
                        </p>

                        {!msg.isStreaming && msg.isWelcome ? (
                          <Link
                            href="/contact"
                            onClick={() => setOpen(false)}
                            className="flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-[#E62E2D] via-[#B91C1C] to-[#1B1464] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                          >
                            Book a demo
                          </Link>
                        ) : !msg.isStreaming &&
                          (msg.showDemoAction ||
                            (msg.href && msg.linkLabel)) ? (
                          <motion.div
                            initial={
                              prefersReducedMotion ? false : { opacity: 0, y: 4 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.2,
                            }}
                            className="flex flex-wrap items-center gap-2"
                          >
                            {msg.showDemoAction ? (
                              <Link
                                href="/contact"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center rounded-lg bg-gradient-to-r from-[#E62E2D] to-[#1B1464] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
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
                          </motion.div>
                        ) : null}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {isTyping ? (
                <div className="inline-flex items-center gap-1.5 py-1 text-[11px] font-medium text-[#1B1464]/75">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E62E2D] animate-bounce motion-reduce:animate-none" />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#7C1E58] animate-bounce motion-reduce:animate-none"
                    style={{ animationDelay: "0.14s" }}
                  />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#1B1464] animate-bounce motion-reduce:animate-none"
                    style={{ animationDelay: "0.28s" }}
                  />
                  <span className="ml-0.5">Thinking...</span>
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            {/* 4. CLEAN COMPOSER (CLAAPS gradient accent) */}
            <div className="shrink-0 border-t border-[#1B1464]/10 bg-white/95 px-3.5 pb-2.5 pt-2 backdrop-blur-sm">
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
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464] ${
                    input.trim().length > 0
                      ? "bg-gradient-to-r from-[#E62E2D] to-[#1B1464] text-white shadow-sm hover:opacity-95"
                      : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  }`}
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Minimized Launcher Pill / Icon-Only Circular X Close Button */}
      <motion.button
        ref={toggleButtonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        initial={
          prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.95 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.03 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.24,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={
          open
            ? "pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-[#E62E2D] via-[#1B1464] to-[#0D0A3B] text-white shadow-[0_14px_34px_-8px_rgba(13,10,59,0.55)] ring-1 ring-white/25 transition-all hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D] focus-visible:ring-offset-2"
            : "group pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0D0A3B] via-[#1B1464] to-[#2D248A] px-3.5 py-2.5 text-left text-white shadow-[0_14px_34px_-8px_rgba(13,10,59,0.55)] ring-1 ring-white/15 transition-all hover:ring-[#E62E2D]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E2D] focus-visible:ring-offset-2"
        }
        aria-expanded={open}
        aria-controls="claaps-chatbot-dialog"
        aria-label={open ? `Close ${agentName}` : `Open ${agentName}, AI Assistant`}
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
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
