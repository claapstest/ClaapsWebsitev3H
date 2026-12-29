import type { CSSProperties } from "react";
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

interface ConnectorSpec {
  id: string;
  d: string;
  color: string;
  duration: string;
  delay: string;
  dashed?: boolean;
}

const DESKTOP_CONNECTORS: ConnectorSpec[] = [
  // Main horizontal flow (y = 124)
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
  // Bottom trigger feeding into n8n Workflow
  {
    id: "trigger-to-workflow",
    d: "M 134 202 C 165 202, 200 175, 200 124",
    color: "#E62E2D",
    duration: "2.8s",
    delay: "0.25s",
    dashed: true,
  },
  // Top AI Orchestrator feedback arcs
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
  // Branching outputs from Execute (465, 124) to Endpoints (578, y)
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

const PIPELINE_NODES = [
  {
    label: "AI Agent",
    icon: Bot,
    left: "10.6%",
    top: "51.7%",
    accent: "primary" as const,
    delay: "0s",
  },
  {
    label: "n8n Flow",
    icon: Workflow,
    left: "31.25%",
    top: "51.7%",
    accent: "accent" as const,
    delay: "0.45s",
  },
  {
    label: "API & RAG",
    icon: Cpu,
    left: "52.3%",
    top: "51.7%",
    accent: "primary" as const,
    delay: "0.9s",
  },
  {
    label: "Execute",
    icon: Play,
    left: "72.7%",
    top: "51.7%",
    accent: "accent" as const,
    delay: "1.35s",
  },
];

const ENDPOINT_NODES = [
  {
    label: "CRM",
    icon: MessageSquare,
    top: "21.7%",
  },
  {
    label: "Docs",
    icon: Database,
    top: "51.7%",
  },
  {
    label: "Ops",
    icon: Send,
    top: "81.7%",
  },
];

function dotStyle(duration: string, delay: string): CSSProperties {
  return {
    "--pulse-duration": duration,
    "--pulse-delay": delay,
  } as CSSProperties;
}

export function N8nAutomationStrip() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none rounded-2xl border border-line/80 bg-gradient-to-br from-surface-muted/90 via-white to-indigo-50/40 p-3 shadow-sm sm:p-4"
    >
      {/* Subtle header bar */}
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-line/60 pb-2">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-accent/85" />
          <span>n8n AI Automation</span>
        </div>
        <span className="text-[10px] font-medium text-ink-muted/80">
          Live Orchestration
        </span>
      </div>

      {/* Desktop / Tablet Node-and-Pulse Canvas */}
      <div className="relative hidden h-[240px] w-full overflow-hidden rounded-xl bg-grid-subtle bg-grid-24 sm:block">
        <svg
          viewBox="0 0 640 240"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {DESKTOP_CONNECTORS.map((conn) => (
            <g key={conn.id}>
              <path
                d={conn.d}
                fill="none"
                stroke="rgba(27, 20, 100, 0.14)"
                strokeWidth="1.5"
                strokeDasharray={conn.dashed ? "4 5" : undefined}
                vectorEffect="nonScalingStroke"
              />
              <path
                d={conn.d}
                fill="none"
                stroke={conn.color}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="0.5 99.5"
                pathLength={100}
                opacity="0.24"
                vectorEffect="nonScalingStroke"
                className="n8n-flow-dot"
                style={dotStyle(conn.duration, conn.delay)}
              />
              <path
                d={conn.d}
                fill="none"
                stroke={conn.color}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="0.5 99.5"
                pathLength={100}
                vectorEffect="nonScalingStroke"
                className="n8n-flow-dot"
                style={dotStyle(conn.duration, conn.delay)}
              />
            </g>
          ))}
        </svg>

        {/* Top Orchestrator Node */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "52.3%", top: "15.8%" }}
        >
          <div className="flex items-center gap-1.5 rounded-full border border-line-strong/80 bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <Cloud className="h-3 w-3 text-brand-primary" />
            <span className="whitespace-nowrap text-[10px] font-semibold text-brand-primary">
              Orchestrator
            </span>
          </div>
        </div>

        {/* Bottom Trigger Pill */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "20.9%", top: "84.2%" }}
        >
          <div className="flex items-center gap-1 rounded-full border border-line-strong/80 bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <Zap className="h-3 w-3 text-brand-accent" />
            <span className="whitespace-nowrap text-[10px] font-semibold text-ink-secondary">
              Trigger
            </span>
          </div>
        </div>

        {/* Main 4 Pipeline Nodes */}
        {PIPELINE_NODES.map((node) => {
          const Icon = node.icon;
          const isAccent = node.accent === "accent";
          return (
            <div
              key={node.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: node.top }}
            >
              <div
                className="n8n-node-ring flex flex-col items-center rounded-xl border border-line-strong/75 bg-white/95 px-2.5 py-2 shadow-sm backdrop-blur-sm"
                style={{ "--node-delay": node.delay } as CSSProperties}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    isAccent
                      ? "bg-brand-accent/10 text-brand-accent"
                      : "bg-brand-primary/10 text-brand-primary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="mt-1 whitespace-nowrap text-[11px] font-bold text-brand-primary">
                  {node.label}
                </span>
              </div>
            </div>
          );
        })}

        {/* Right Branching Endpoint Pills */}
        {ENDPOINT_NODES.map((ep) => {
          const Icon = ep.icon;
          return (
            <div
              key={ep.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: "90.3%", top: ep.top }}
            >
              <div className="flex items-center gap-1 rounded-full border border-line-strong/75 bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
                <Icon className="h-3 w-3 text-brand-primary" />
                <span className="whitespace-nowrap text-[10px] font-semibold text-ink-secondary">
                  {ep.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Mobile Node-and-Pulse Strip */}
      <div className="relative flex items-center justify-between gap-2 rounded-xl bg-grid-subtle bg-grid-24 px-2 py-3.5 sm:hidden">
        <svg
          viewBox="0 0 360 60"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M 45 30 L 315 30"
            fill="none"
            stroke="rgba(27, 20, 100, 0.14)"
            strokeWidth="1.5"
            vectorEffect="nonScalingStroke"
          />
          <path
            d="M 45 30 L 315 30"
            fill="none"
            stroke="#E62E2D"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="0.8 99.2"
            pathLength={100}
            opacity="0.25"
            vectorEffect="nonScalingStroke"
            className="n8n-flow-dot"
            style={dotStyle("2.6s", "0s")}
          />
          <path
            d="M 45 30 L 315 30"
            fill="none"
            stroke="#E62E2D"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="0.8 99.2"
            pathLength={100}
            vectorEffect="nonScalingStroke"
            className="n8n-flow-dot"
            style={dotStyle("2.6s", "0s")}
          />
        </svg>

        {[
          { label: "AI Agent", icon: Bot },
          { label: "n8n Flow", icon: Workflow },
          { label: "Deliver", icon: Send },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="relative z-10 flex items-center gap-1.5 rounded-lg border border-line-strong/80 bg-white/95 px-2.5 py-1.5 shadow-sm"
            >
              <Icon className="h-3.5 w-3.5 text-brand-primary" />
              <span className="text-[11px] font-semibold text-brand-primary">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
