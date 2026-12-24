"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  LayoutDashboard,
  Lock,
  MessageSquare,
  PhoneCall,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { chatbotFaqs, matchChatbotReply } from "@/content/chatbotFaq";
import { solutions } from "@/content/solutions";
import { redactPii } from "@/lib/redactPii";

type ConsoleTabId = "workspace" | "voice" | "rag" | "workflows" | "security";

interface MiniMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  href?: string;
  linkLabel?: string;
  redacted?: boolean;
}

const SIDEBAR_TABS: {
  id: ConsoleTabId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "workspace", label: "Workspace", icon: LayoutDashboard },
  { id: "voice", label: "Voice Agents", icon: PhoneCall },
  { id: "rag", label: "RAG Search", icon: FileSearch },
  { id: "workflows", label: "Workflows", icon: Workflow },
  { id: "security", label: "Security", icon: Lock },
];

const BLUEPRINTS = [
  {
    id: "inbound-call-triage",
    name: "Inbound Call Triage",
    category: "Voice Agents",
    status: "Draft template",
    slug: "ai-calling-voice-agents",
    summary:
      "Greets callers, classifies intent, captures structured contact details, and routes urgent requests to staff.",
    rollout: "Scoped per team",
  },
  {
    id: "internal-sop-assistant",
    name: "Internal SOP Assistant",
    category: "RAG Search",
    status: "Citation-backed",
    slug: "rag-enterprise-knowledge-search",
    summary:
      "Indexes approved manuals and SOPs so teams get plain-English answers with inline source citations.",
    rollout: "Scoped per team",
  },
  {
    id: "invoice-po-routing",
    name: "Invoice & PO Routing",
    category: "Automation",
    status: "Schema-checked",
    slug: "intelligent-document-automation",
    summary:
      "Extracts fields from recurring invoices and purchase orders, validates schemas, and routes exceptions for review.",
    rollout: "Scoped per team",
  },
];

const VOICE_FLOW_STEPS = [
  {
    step: "01",
    title: "Greeting & Intent",
    prompt: "“Thanks for calling CLAAPS. Are you calling about scheduling, support, or a project demo?”",
    action: "Classifies caller intent & checks business hours.",
  },
  {
    step: "02",
    title: "Structured Capture",
    prompt: "“Got it — I can help log your request. Could you share your preferred callback window?”",
    action: "Captures validated fields with PII masking rules.",
  },
  {
    step: "03",
    title: "Summary & Handoff",
    prompt: "“I’ve summarized your note and routed it to our team. Connecting you to a specialist now.”",
    action: "Logs summary to CRM/ticket queue with warm transfer.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Discover",
    detail: "Map bottlenecks, review sample inputs, and agree on measurable pilot goals.",
  },
  {
    num: "02",
    title: "Design",
    detail: "Define schemas, data boundaries, citation rules, and human-review checkpoints.",
  },
  {
    num: "03",
    title: "Build",
    detail: "Develop typed pipelines, accessible UI views, and Zod-validated API routes.",
  },
  {
    num: "04",
    title: "Integrate",
    detail: "Connect webhooks, CRM/ERP exports, and role-scoped access safely.",
  },
  {
    num: "05",
    title: "Deploy & Improve",
    detail: "Launch with monitoring, runbooks, and continuous accuracy reviews.",
  },
];

const INITIAL_MINI_MESSAGES: MiniMessage[] = [
  {
    id: "m-welcome",
    role: "bot",
    text: "Hi! Ask about Voice Agents, RAG Search, Workflow Automation, or test PII masking.",
  },
];

export function OperationsConsole() {
  const [activeTab, setActiveTab] = useState<ConsoleTabId>("workspace");
  const [expandedBlueprint, setExpandedBlueprint] = useState<string | null>(
    "inbound-call-triage"
  );
  const [voiceStep, setVoiceStep] = useState(0);
  const [ragQuery, setRagQuery] = useState("");
  const [workflowIdx, setWorkflowIdx] = useState(0);
  const [piiSample, setPiiSample] = useState("");

  // Embedded mini-assistant state
  const [miniInput, setMiniInput] = useState("");
  const [miniMessages, setMiniMessages] = useState<MiniMessage[]>(
    INITIAL_MINI_MESSAGES
  );
  const miniEndRef = useRef<HTMLDivElement>(null);

  const ragResults = useMemo(() => {
    const q = ragQuery.trim().toLowerCase();
    const combined = [
      ...chatbotFaqs.map((item) => ({
        id: `faq-${item.id}`,
        title: item.question,
        snippet: item.answer,
        source: `FAQ · ${item.category}`,
        href: item.followUpHref || "/ai-solutions",
      })),
      ...solutions.map((sol) => ({
        id: `sol-${sol.slug}`,
        title: sol.title,
        snippet: sol.summary,
        source: `Solution · ${sol.category}`,
        href: `/ai-solutions/${sol.slug}`,
      })),
    ];

    if (!q) return combined.slice(0, 4);
    return combined
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.snippet.toLowerCase().includes(q) ||
          entry.source.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [ragQuery]);

  const piiResult = useMemo(() => redactPii(piiSample), [piiSample]);

  function sendMiniPrompt(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const { sanitized, didRedact } = redactPii(trimmed);
    const match = matchChatbotReply(sanitized);

    const userMsg: MiniMessage = {
      id: `mu-${Date.now()}`,
      role: "user",
      text: sanitized,
      redacted: didRedact,
    };

    const botMsg: MiniMessage = match
      ? {
          id: `mb-${Date.now() + 1}`,
          role: "bot",
          text: match.answer,
          href: match.followUpHref,
          linkLabel: match.followUpLabel,
        }
      : {
          id: `mb-${Date.now() + 1}`,
          role: "bot",
          text: "No exact local FAQ match yet. Visit our Contact page for a tailored answer.",
          href: "/contact",
          linkLabel: "Go to Contact",
        };

    setMiniMessages((prev) => [...prev.slice(-6), userMsg, botMsg]);
    setMiniInput("");
    requestAnimationFrame(() => {
      miniEndRef.current?.scrollIntoView({ behavior: "auto", block: "nearest" });
    });
  }

  function handleMiniSubmit(e: FormEvent) {
    e.preventDefault();
    sendMiniPrompt(miniInput);
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-line bg-white shadow-elevated ring-1 ring-brand-primary/5">
      {/* Window chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-accent/80" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-brand-primary/40" aria-hidden="true" />
          <span className="ml-2 text-xs font-semibold text-brand-primary sm:text-sm">
            CLAAPS AI Operations Console
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
            Illustrative UI Preview
          </span>
          <span className="hidden items-center gap-1.5 rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary sm:inline-flex">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Local Privacy Mode
          </span>
        </div>
      </div>

      {/* Mobile horizontal tab strip */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b border-line bg-surface-muted/60 px-3 py-2.5 lg:hidden"
        role="tablist"
        aria-label="Console tabs"
      >
        {SIDEBAR_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-brand-primary text-white shadow-sm"
                  : "bg-white text-ink-secondary border border-line hover:text-brand-primary"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Console grid */}
      <div className="grid lg:grid-cols-12">
        {/* Desktop left sidebar */}
        <aside className="hidden border-r border-line bg-surface-muted/60 p-5 lg:col-span-3 lg:block xl:col-span-2">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Solutions Suite
          </p>
          <div
            className="mt-3 space-y-1"
            role="tablist"
            aria-orientation="vertical"
            aria-label="Operations console views"
          >
            {SIDEBAR_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    isActive
                      ? "bg-brand-primary text-white shadow-sm"
                      : "text-ink-secondary hover:bg-white hover:text-brand-primary"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-line bg-white p-3">
            <p className="text-[11px] font-bold text-brand-primary">
              PII Redaction Guard
            </p>
            <p className="mt-1 text-[11px] leading-snug text-ink-muted">
              Emails, phones, cards &amp; API keys masked locally before display.
            </p>
          </div>
        </aside>

        {/* Main workspace + embedded assistant */}
        <div className="grid min-w-0 gap-5 p-4 sm:gap-6 sm:p-6 md:grid-cols-12 lg:col-span-9 xl:col-span-10">
          {/* Dynamic Middle Panel */}
          <div className="min-w-0 md:col-span-7">
            {activeTab === "workspace" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-brand-primary sm:text-base">
                      Active Solution Blueprints
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Click any blueprint to inspect details or open its page
                    </p>
                  </div>
                  <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-ink-secondary">
                    Draft View
                  </span>
                </div>

                <div className="divide-y divide-line rounded-xl border border-line bg-white">
                  {BLUEPRINTS.map((bp) => {
                    const isOpen = expandedBlueprint === bp.id;
                    return (
                      <div key={bp.id} className="transition-colors hover:bg-surface-muted/40">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBlueprint(isOpen ? null : bp.id)
                          }
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-brand-primary sm:text-sm">
                              {bp.name}
                            </p>
                            <p className="text-[11px] text-ink-muted">{bp.category}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/8 px-2.5 py-1 text-[11px] font-semibold text-brand-primary">
                              <CheckCircle2
                                className="h-3 w-3 text-brand-accent"
                                aria-hidden="true"
                              />
                              {bp.status}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-ink-muted transition-transform ${
                                isOpen ? "rotate-180" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </button>

                        {isOpen ? (
                          <div className="border-t border-line/70 bg-surface-muted/50 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                            <p>{bp.summary}</p>
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-ink-muted">
                                Rollout: {bp.rollout}
                              </span>
                              <Link
                                href={`/ai-solutions/${bp.slug}`}
                                className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline"
                              >
                                Open Solution
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-line bg-surface-muted/70 p-3.5">
                    <p className="text-[11px] text-ink-muted">AI Domains</p>
                    <p className="mt-1 text-xl font-extrabold text-brand-primary">5</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-muted/70 p-3.5">
                    <p className="text-[11px] text-ink-muted">Delivery Steps</p>
                    <p className="mt-1 text-xl font-extrabold text-brand-primary">5</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-muted/70 p-3.5">
                    <p className="text-[11px] text-ink-muted">Code Ownership</p>
                    <p className="mt-1 text-xl font-extrabold text-brand-accent">100%</p>
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === "voice" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-brand-primary sm:text-base">
                      Sample Call-Triage Flow
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Step through an illustrative inbound call script
                    </p>
                  </div>
                  <Link
                    href="/ai-solutions/ai-calling-voice-agents"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:underline"
                  >
                    Voice Agents
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {VOICE_FLOW_STEPS.map((s, idx) => (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setVoiceStep(idx)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        voiceStep === idx
                          ? "border-brand-primary bg-brand-primary text-white"
                          : "border-line bg-white text-ink-secondary hover:border-brand-primary/40"
                      }`}
                    >
                      <span className="block text-[10px] font-bold opacity-80">
                        Step {s.step}
                      </span>
                      <span className="block truncate text-xs font-semibold">
                        {s.title}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-3 rounded-xl border border-line bg-surface-muted/60 p-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-bold text-brand-primary">
                      {VOICE_FLOW_STEPS[voiceStep].title}
                    </p>
                  </div>
                  <p className="rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm italic text-ink">
                    {VOICE_FLOW_STEPS[voiceStep].prompt}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    <strong>Behind the scenes:</strong>{" "}
                    {VOICE_FLOW_STEPS[voiceStep].action}
                  </p>
                </div>
              </div>
            ) : null}

            {activeTab === "rag" ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-brand-primary sm:text-base">
                    Local RAG Knowledge Search
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Live client-side filter across local FAQs &amp; solution blueprints
                  </p>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <label htmlFor="console-rag-search" className="sr-only">
                    Search local FAQs and solutions
                  </label>
                  <input
                    id="console-rag-search"
                    type="search"
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    placeholder="Try 'voice', 'security', 'invoice', 'analytics'..."
                    className="w-full rounded-control border border-line-strong bg-surface-muted py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                  />
                </div>

                <div className="max-h-[220px] space-y-2 overflow-y-auto pr-1">
                  {ragResults.length === 0 ? (
                    <p className="rounded-lg border border-line bg-surface-muted p-4 text-center text-xs text-ink-muted">
                      No matching local entries found. Try another keyword.
                    </p>
                  ) : (
                    ragResults.map((res) => (
                      <Link
                        key={res.id}
                        href={res.href}
                        className="block rounded-lg border border-line bg-white p-3 transition-colors hover:border-brand-primary/40 hover:bg-surface-muted/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-brand-primary">
                            {res.title}
                          </p>
                          <span className="shrink-0 rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                            {res.source}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-secondary">
                          {res.snippet}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {activeTab === "workflows" ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-brand-primary sm:text-base">
                    5-Step Delivery Status View
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Select any phase to inspect what our team delivers
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {WORKFLOW_STEPS.map((st, idx) => (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => setWorkflowIdx(idx)}
                      className={`rounded-lg border px-2 py-2.5 text-center transition-colors ${
                        workflowIdx === idx
                          ? "border-brand-primary bg-brand-primary text-white"
                          : "border-line bg-white text-ink-secondary hover:border-brand-primary/40"
                      }`}
                    >
                      <span className="block text-[10px] font-extrabold opacity-80">
                        {st.num}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold">
                        {st.title.split(" ")[0]}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-line bg-surface-muted/60 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-accent">
                    Phase {WORKFLOW_STEPS[workflowIdx].num}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-brand-primary">
                    {WORKFLOW_STEPS[workflowIdx].title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {WORKFLOW_STEPS[workflowIdx].detail}
                  </p>
                </div>
              </div>
            ) : null}

            {activeTab === "security" ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-brand-primary sm:text-base">
                    Live PII Redaction Tester
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Runs entirely in your browser using the shared{" "}
                    <code className="rounded bg-surface-subtle px-1 py-0.5 text-[11px] font-mono text-brand-primary">
                      redactPii()
                    </code>{" "}
                    helper. Nothing is sent over the network.
                  </p>
                </div>

                <div>
                  <label htmlFor="console-pii-input" className="sr-only">
                    Test PII redaction input
                  </label>
                  <textarea
                    id="console-pii-input"
                    rows={3}
                    value={piiSample}
                    onChange={(e) => setPiiSample(e.target.value)}
                    placeholder="Type a fake email, phone (555-234-5678), 16-digit card, or sk-testkey123456789..."
                    className="w-full rounded-control border border-line-strong bg-surface-muted px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15 sm:text-sm"
                  />
                </div>

                <div className="rounded-xl border border-line bg-surface-muted/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Masked Output
                    </p>
                    {piiResult.didRedact ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent/15 px-2 py-0.5 text-[10px] font-semibold text-brand-accent">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        PII Redacted
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-ink-muted">
                        No sensitive pattern detected
                      </span>
                    )}
                  </div>
                  <p className="mt-2 min-h-[2.25rem] break-words rounded-lg border border-line bg-white px-3 py-2 font-mono text-xs text-brand-primary">
                    {piiSample.trim()
                      ? piiResult.sanitized
                      : "Masked preview will appear here..."}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {/* Real Embedded CLAAPS Assistant Panel */}
          <div className="flex min-w-0 flex-col rounded-xl border border-line bg-surface-muted/60 p-4 md:col-span-5">
            <div className="flex items-center gap-2.5 border-b border-line pb-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-brand-primary sm:text-sm">
                  CLAAPS Assistant
                </p>
                <p className="text-[10px] text-ink-muted">
                  Local FAQ &middot; Zero paid APIs
                </p>
              </div>
            </div>

            <div
              className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1 text-xs max-h-[190px] min-h-[140px]"
              aria-live="polite"
            >
              {miniMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3 py-2 leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-br-sm bg-brand-primary text-white"
                        : "rounded-bl-sm border border-line bg-white text-ink-secondary shadow-sm"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.redacted ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-white/90">
                        <ShieldAlert className="h-2.5 w-2.5" />
                        Masked locally
                      </span>
                    ) : null}
                    {msg.href && msg.linkLabel ? (
                      <Link
                        href={msg.href}
                        className="mt-1.5 inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline"
                      >
                        {msg.linkLabel}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
              <div ref={miniEndRef} />
            </div>

            <form
              onSubmit={handleMiniSubmit}
              className="mt-3 flex items-center gap-2 border-t border-line pt-3"
            >
              <label htmlFor="hero-mini-chat-input" className="sr-only">
                Ask CLAAPS Assistant
              </label>
              <input
                id="hero-mini-chat-input"
                type="text"
                value={miniInput}
                onChange={(e) => setMiniInput(e.target.value)}
                placeholder="Ask a question..."
                autoComplete="off"
                className="min-w-0 flex-1 rounded-control border border-line-strong bg-white px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
              />
              <button
                type="submit"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-accent text-white transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                aria-label="Send message to CLAAPS Assistant"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  sendMiniPrompt("What can AI Calling / Voice Agents handle?")
                }
                className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-primary transition-colors hover:border-brand-primary hover:bg-brand-primary/5"
              >
                Voice Agents
              </button>
              <button
                type="button"
                onClick={() =>
                  sendMiniPrompt("How does RAG & Enterprise Knowledge Search work?")
                }
                className="rounded-full border border-line-strong bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-primary transition-colors hover:border-brand-primary hover:bg-brand-primary/5"
              >
                RAG Search
              </button>
              <Link
                href="/contact"
                className="rounded-full border border-brand-accent/40 bg-brand-accent-soft px-2.5 py-1 text-[11px] font-semibold text-brand-accent transition-colors hover:bg-brand-accent hover:text-white"
              >
                Request Demo
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
