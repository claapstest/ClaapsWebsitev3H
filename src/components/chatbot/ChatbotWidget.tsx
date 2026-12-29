"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  MessageSquare,
  Mic,
  MicOff,
  Search,
  Send,
  ShieldAlert,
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

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "bot",
    text: `Hi! I'm Sandesh, your CLAAPS AI Assistant. ${chatbotGreeting.replace(/^Hi! I’m the CLAAPS Assistant\.\s*/i, "")}`,
  },
];

function SandeshAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  return (
    <span
      className={`relative inline-flex ${dim} shrink-0 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-[#2B228F] via-brand-primary to-brand-accent text-xs font-extrabold tracking-tight text-white shadow-sm`}
      aria-hidden="true"
    >
      S
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-brand-primary bg-emerald-400" />
    </span>
  );
}

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  // Zero-API browser voice controls
  const [isListening, setIsListening] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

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
    endRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [messages, open, prefersReducedMotion]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsListening(false);
    }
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
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakText(text: string) {
    if (!voiceReplyEnabled) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Voice reply is not supported in this browser.");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceNotice("Unable to play voice reply in this browser.");
    }
  }

  function handleToggleVoiceReply() {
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

  function handleToggleListening() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(
        "Voice input (SpeechRecognition) is not supported in this browser. Try Chrome or Edge, or type your question."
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
        setVoiceNotice("Could not capture voice input. Please check mic permissions or type instead.");
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceNotice("Unable to start voice recognition in this browser.");
      setIsListening(false);
    }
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
    speakText(faq.answer);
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
    speakText(botReplyText);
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
            className="pointer-events-auto flex h-[540px] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-card border border-line bg-white shadow-elevated"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 bg-brand-primary px-4 py-3 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <SandeshAvatar size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold leading-tight">
                    Sandesh
                  </p>
                  <p className="truncate text-[11px] text-white/75">
                    CLAAPS AI Assistant &bull; Local FAQ
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleToggleVoiceReply}
                  className={`rounded-md p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    voiceReplyEnabled
                      ? "bg-brand-accent text-white"
                      : "text-white/80 hover:bg-white/15 hover:text-white"
                  }`}
                  aria-pressed={voiceReplyEnabled}
                  aria-label={
                    voiceReplyEnabled
                      ? "Turn off voice replies"
                      : "Turn on voice replies"
                  }
                  title={
                    voiceReplyEnabled
                      ? "Voice replies enabled"
                      : "Enable browser voice replies"
                  }
                >
                  {voiceReplyEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>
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
                className="flex items-start justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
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

            {/* Messages */}
            <div
              className="flex-1 space-y-3 overflow-y-auto bg-surface-muted p-4"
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
                            ? "rounded-br-sm bg-brand-primary text-white"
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
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:underline"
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
                            className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-left text-[11px] font-medium text-brand-primary transition-colors hover:border-brand-primary hover:bg-brand-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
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
                        className="rounded-full border border-line-strong bg-white px-3 py-1.5 text-left text-xs font-medium text-brand-primary transition-colors hover:border-brand-primary hover:bg-brand-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                      >
                        {faq.question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            {/* Dynamic related questions & search/voice input */}
            <div className="border-t border-line bg-white">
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
                                ? "bg-brand-primary text-white"
                                : "bg-white text-ink hover:bg-brand-primary/5"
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
                        className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-[11px] font-medium text-brand-primary hover:border-brand-primary hover:bg-brand-primary/5"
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
                      isListening ? "Listening..." : "Ask Sandesh or search FAQs..."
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
                    className="w-full rounded-control border border-line-strong bg-surface-muted py-2 pl-8 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleToggleListening}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    isListening
                      ? "animate-pulse border-brand-accent bg-brand-accent/15 text-brand-accent"
                      : "border-line-strong bg-surface-muted text-brand-primary hover:border-brand-primary hover:bg-brand-primary/5"
                  }`}
                  aria-pressed={isListening}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                  title="Browser Speech-to-Text (zero paid APIs)"
                >
                  {isListening ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brand-accent text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <p className="px-3 pb-2.5 text-[10px] text-ink-muted">
                Zero paid APIs &bull; Emails, phones, cards &amp; API keys masked locally.
              </p>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <button
        ref={toggleButtonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-brand-primary py-2 pl-2.5 pr-4 text-left text-white shadow-elevated transition-colors hover:bg-brand-primary-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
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
            <X className="ml-1.5 h-5 w-5" />
            <span className="text-sm font-semibold">Close</span>
          </>
        ) : (
          <>
            <SandeshAvatar size="sm" />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-xs font-bold">Ask Sandesh</span>
              <span className="text-[10px] text-white/75">
                CLAAPS AI Assistant
              </span>
            </span>
            <MessageSquare
              className="h-4 w-4 text-brand-accent sm:hidden"
              aria-hidden="true"
            />
          </>
        )}
      </button>
    </div>
  );
}
