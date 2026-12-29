"use client";

import { useState, type CSSProperties } from "react";
import {
  Bot,
  Cloud,
  Cpu,
  Database,
  MessageSquare,
  Play,
  Send,
  Workflow,
  Zap,
} from "lucide-react";

type NodeId = "agent" | "workflow" | "api" | "execute";

interface ConnectorSpec {
  id: string;
  d: string;
  color: string;
  duration: string;
  delay: string;
  dashed?: boolean;
}

interface PipelineNodeSpec {
  id: NodeId;
  step: string;
  label: string;
  icon: typeof Bot;
  left: string;
  top: string;
  accent: "primary" | "accent";
  delay: string;
  summary: string;
  sampleLabel: string;
  samplePayload: string;
}

const DESKTOP_CONNECTORS: ConnectorSpec[] = [
  {
    id: "agent-to-workflow",
    d: "M 68 124 L 200 124",
    color: "#2D248A",
    duration: "2.4s",
    delay: "0s",
  },
  {
    id: "workflow-to-api",
    d: "M 200 124 L 335 124",
    color: "#E62E2D",
    duration: "2.4s",
    delay: "0.45s",
  },
  {
    id: "api-to-execute",
    d: "M 335 124 L 465 124",
    color: "#2D248A",
    duration: "2.4s",
    delay: "0.9s",
  },
  {
    id: "trigger-to-workflow",
    d: "M 134 202 C 165 202, 200 175, 200 124",
    color: "#E62E2D",
    duration: "2.8s",
    delay: "0.25s",
    dashed: true,
  },
  {
    id: "workflow-to-cloud",
    d: "M 200 124 C 200 56, 250 38, 335 38",
    color: "#E62E2D",
    duration: "3.4s",
    delay: "0.3s",
    dashed: true,
  },
  {
    id: "cloud-to-execute",
    d: "M 335 38 C 415 38, 465 56, 465 124",
    color: "#2D248A",
    duration: "3.4s",
    delay: "1.6s",
    dashed: true,
  },
  {
    id: "api-to-cloud",
    d: "M 335 124 L 335 38",
    color: "#2D248A",
    duration: "2.8s",
    delay: "1.0s",
    dashed: true,
  },
  {
    id: "execute-to-crm",
    d: "M 465 124 C 510 124, 520 52, 578 52",
    color: "#E62E2D",
    duration: "2.6s",
    delay: "1.35s",
  },
  {
    id: "execute-to-docs",
    d: "M 465 124 L 578 124",
    color: "#2D248A",
    duration: "2.6s",
    delay: "1.6s",
  },
  {
    id: "execute-to-ops",
    d: "M 465 124 C 510 124, 520 196, 578 196",
    color: "#E62E2D",
    duration: "2.6s",
    delay: "1.85s",
  },
];

const PIPELINE_NODES: PipelineNodeSpec[] = [
  {
    id: "agent",
    step: "01",
    label: "AI Agent",
    icon: Bot,
    left: "10.6%",
    top: "51.7%",
    accent: "primary",
    delay: "0s",
    summary: "Captures user intent and redacts sensitive fields before routing.",
    sampleLabel: "Sample Input Event",
    samplePayload: `{
  "channel": "web-assistant",
  "intent": "demo_request",
  "pii_masked": true
}`,
  },
  {
    id: "workflow",
    step: "02",
    label: "n8n Flow",
    icon: Workflow,
    left: "31.25%",
    top: "51.7%",
    accent: "accent",
    delay: "0.45s",
    summary: "Validates schema rules, applies branching logic, and schedules tasks.",
    sampleLabel: "Workflow Decision",
    samplePayload: `{
  "route": "rag_lookup_then_notify",
  "approval_gate": "enabled",
  "retry_policy": "3x backoff"
}`,
  },
  {
    id: "api",
    step: "03",
    label: "API & RAG",
    icon: Cpu,
    left: "52.3%",
    top: "51.7%",
    accent: "primary",
    delay: "0.9s",
    summary: "Retrieves cited policy snippets and queries approved internal endpoints.",
    sampleLabel: "Retrieved Context",
    samplePayload: `{
  "sources": ["sop-onboarding.md", "faq-security"],
  "citations_verified": true,
  "latency_mode": "local"
}`,
  },
  {
    id: "execute",
    step: "04",
    label: "Execute",
    icon: Play,
    left: "72.7%",
    top: "51.7%",
    accent: "accent",
    delay: "1.35s",
    summary: "Dispatches structured outputs to CRM, Docs, and Ops queues with audit logs.",
    sampleLabel: "Action Output",
    samplePayload: `{
  "targets": ["CRM", "Docs", "Ops"],
  "reference_id": "CLP-DEMO01",
  "status": "completed"
}`,
  },
];

const ENDPOINT_NODES = [
  { label: "CRM", icon: MessageSquare, top: "21.7%" },
  { label: "Docs", icon: Database, top: "51.7%" },
  { label: "Ops", icon: Send, top: "81.7%" },
];

export function N8nAutomationStrip() {
  const [activeNodeId, setActiveNodeId] = useState<NodeId>("agent");
  const activeNode =
    PIPELINE_NODES.find((node) => node.id === activeNodeId) ?? PIPELINE_NODES[0];

  return (
    <div className="select-none rounded-2xl border border-[#0D0A3B]/15 bg-[#EEF2F6] p-3 shadow-sm sm:p-4">
      {/* Header bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-line-strong/60 pb-2">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0D0A3B]">
          <span className="h-2 w-2 rounded-full bg-[#E62E2D]" />
          <span>n8n AI Automation</span>
        </div>
        <span className="rounded-full border border-[#0D0A3B]/15 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0D0A3B]">
          Step {activeNode.step} &middot; {activeNode.label}
        </span>
      </div>

      {/* Desktop / Tablet Interactive Node-and-Arrow Canvas */}
      <div className="relative hidden h-[240px] w-full overflow-hidden rounded-xl border border-line/80 bg-[#F8FAFC] bg-grid-subtle bg-grid-24 sm:block">
        <svg
          viewBox="0 0 640 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="n8n-base-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path
                d="M 1 1.5 L 8 5 L 1 8.5 L 3 5 Z"
                fill="rgba(27, 20, 100, 0.28)"
              />
            </marker>
          </defs>

          {DESKTOP_CONNECTORS.map((conn) => (
            <g key={conn.id}>
              <path
                d={conn.d}
                fill="none"
                stroke="rgba(27, 20, 100, 0.18)"
                strokeWidth="1.5"
                strokeDasharray={conn.dashed ? "4 5" : undefined}
                markerMid="url(#n8n-base-arrow)"
                vectorEffect="nonScalingStroke"
              />
              <g className="n8n-arrow-pulse motion-reduce:hidden">
                <path
                  d="M -6 -4.5 L 5 0 L -6 4.5 L -3 0 Z"
                  fill={conn.color}
                >
                  <animateMotion
                    dur={conn.duration}
                    begin={conn.delay}
                    repeatCount="indefinite"
                    rotate="auto"
                    path={conn.d}
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.12;0.88;1"
                    dur={conn.duration}
                    begin={conn.delay}
                    repeatCount="indefinite"
                  />
                </path>
              </g>
            </g>
          ))}
        </svg>

        {/* Top Orchestrator Node */}
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "52.3%", top: "15.8%" }}
        >
          <div className="flex items-center gap-1.5 rounded-full border border-line-strong/80 bg-white px-2.5 py-1 shadow-sm">
            <Cloud className="h-3 w-3 text-[#0D0A3B]" />
            <span className="whitespace-nowrap text-[10px] font-semibold text-[#0D0A3B]">
              Orchestrator
            </span>
          </div>
        </div>

        {/* Bottom Trigger Pill */}
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "20.9%", top: "84.2%" }}
        >
          <div className="flex items-center gap-1 rounded-full border border-line-strong/80 bg-white px-2.5 py-1 shadow-sm">
            <Zap className="h-3 w-3 text-[#E62E2D]" />
            <span className="whitespace-nowrap text-[10px] font-semibold text-ink-secondary">
              Trigger
            </span>
          </div>
        </div>

        {/* Clickable 4 Pipeline Nodes */}
        {PIPELINE_NODES.map((node) => {
          const Icon = node.icon;
          const isAccent = node.accent === "accent";
          const isActive = node.id === activeNodeId;
          return (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: node.top }}
            >
              <button
                type="button"
                onClick={() => setActiveNodeId(node.id)}
                aria-pressed={isActive}
                className={`n8n-node-ring flex flex-col items-center rounded-xl border px-2.5 py-2 shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0A3B] ${
                  isActive
                    ? "scale-105 border-[#0D0A3B] bg-[#0D0A3B] text-white shadow-md ring-2 ring-[#E62E2D]/40"
                    : "border-line-strong/80 bg-white text-[#0D0A3B] hover:-translate-y-0.5 hover:border-[#0D0A3B]/50"
                }`}
                style={{ "--node-delay": node.delay } as CSSProperties}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    isActive
                      ? "bg-[#E62E2D] text-white"
                      : isAccent
                        ? "bg-[#E62E2D]/10 text-[#E62E2D]"
                        : "bg-[#0D0A3B]/10 text-[#0D0A3B]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="mt-1 whitespace-nowrap text-[11px] font-bold">
                  {node.label}
                </span>
              </button>
            </div>
          );
        })}

        {/* Right Branching Endpoint Pills */}
        {ENDPOINT_NODES.map((ep) => {
          const Icon = ep.icon;
          return (
            <div
              key={ep.label}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: "90.3%", top: ep.top }}
            >
              <div className="flex items-center gap-1 rounded-full border border-line-strong/80 bg-white px-2.5 py-1 shadow-sm">
                <Icon className="h-3 w-3 text-[#0D0A3B]" />
                <span className="whitespace-nowrap text-[10px] font-semibold text-ink-secondary">
                  {ep.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Mobile Interactive Node Strip */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {PIPELINE_NODES.map((node) => {
          const Icon = node.icon;
          const isActive = node.id === activeNodeId;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setActiveNodeId(node.id)}
              aria-pressed={isActive}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                isActive
                  ? "border-[#0D0A3B] bg-[#0D0A3B] text-white"
                  : "border-line-strong/80 bg-white text-[#0D0A3B]"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  isActive ? "text-[#FF6B6A]" : "text-[#E62E2D]"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{node.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Step Payload / Output Preview */}
      <div className="mt-3 rounded-xl border border-[#0D0A3B]/15 bg-[#0D0A3B] p-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
          <p className="text-[11px] font-bold">
            <span className="mr-1.5 text-[#FF6B6A]">{activeNode.step}</span>
            {activeNode.label} &mdash;{" "}
            <span className="font-normal text-white/75">
              {activeNode.sampleLabel}
            </span>
          </p>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/80">
            Illustrative
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-white/80">
          {activeNode.summary}
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-black/25 p-2 font-mono text-[10px] leading-relaxed text-blue-100">
          {activeNode.samplePayload}
        </pre>
      </div>
    </div>
  );
}
