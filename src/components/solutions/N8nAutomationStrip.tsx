import {
  Bot,
  Brain,
  Cpu,
  Database,
  MessageSquare,
  Play,
  Send,
  Sparkles,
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

// Wide 1200x320 layout spanning both sides behind the centered hero text
const CONNECTORS: ConnectorSpec[] = [
  // Left cluster -> Center-Left
  {
    id: "trigger-to-agent",
    d: "M 90 230 C 130 230, 140 160, 185 160",
    color: "#E62E2D",
    duration: "3.0s",
    delay: "0s",
    dashed: true,
  },
  {
    id: "agent-to-workflow",
    d: "M 185 160 C 260 160, 290 105, 365 105",
    color: "#818CF8",
    duration: "3.2s",
    delay: "0.4s",
  },
  // Long sweeping bridge across top behind text -> Right cluster
  {
    id: "workflow-to-orchestrator",
    d: "M 365 105 C 460 55, 530 48, 600 48",
    color: "#E62E2D",
    duration: "3.6s",
    delay: "0.7s",
    dashed: true,
  },
  {
    id: "orchestrator-to-api",
    d: "M 600 48 C 670 48, 740 55, 835 105",
    color: "#818CF8",
    duration: "3.6s",
    delay: "1.9s",
    dashed: true,
  },
  // Lower sweeping bridge across bottom behind text
  {
    id: "workflow-to-api-low",
    d: "M 365 105 C 460 265, 740 265, 835 105",
    color: "#818CF8",
    duration: "4.6s",
    delay: "1.1s",
    dashed: true,
  },
  // Right cluster -> Execute & Branching Endpoints
  {
    id: "api-to-execute",
    d: "M 835 105 C 905 105, 935 160, 1005 160",
    color: "#E62E2D",
    duration: "2.8s",
    delay: "1.4s",
  },
  {
    id: "execute-to-crm",
    d: "M 1005 160 C 1065 160, 1075 80, 1130 80",
    color: "#E62E2D",
    duration: "2.8s",
    delay: "1.8s",
  },
  {
    id: "execute-to-docs",
    d: "M 1005 160 L 1130 160",
    color: "#818CF8",
    duration: "2.8s",
    delay: "2.1s",
  },
  {
    id: "execute-to-ops",
    d: "M 1005 160 C 1065 160, 1075 240, 1130 240",
    color: "#E62E2D",
    duration: "2.8s",
    delay: "2.4s",
  },
];

const NODES = [
  { label: "Event Trigger", icon: Zap, left: "7.5%", top: "71.9%", accent: true },
  { label: "Intent", icon: Sparkles, left: "15.4%", top: "50%", accent: false },
  { label: "AI Agent", icon: Bot, left: "30.4%", top: "32.8%", accent: true },
  { label: "Reasoning", icon: Brain, left: "50%", top: "15%", accent: false },
  { label: "Memory & RAG", icon: Database, left: "69.6%", top: "32.8%", accent: false },
  { label: "Tool Action", icon: Play, left: "83.75%", top: "50%", accent: true },
  { label: "CRM", icon: MessageSquare, left: "94.2%", top: "25%", accent: false },
  { label: "API", icon: Cpu, left: "94.2%", top: "50%", accent: false },
  { label: "Alerts", icon: Send, left: "94.2%", top: "75%", accent: false },
];

/**
 * Ambient, non-interactive AI Agent workflow node-and-arrow backdrop blended
 * directly into the dark navy AI Solutions hero background.
 */
export function N8nAutomationStrip() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] hidden overflow-hidden select-none md:block"
    >
      <div className="relative mx-auto h-full w-full max-w-[1440px] opacity-60">
        <svg
          viewBox="0 0 1200 320"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <marker
              id="n8n-bg-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto"
            >
              <path
                d="M 1 1.5 L 8 5 L 1 8.5 L 3 5 Z"
                fill="rgba(255, 255, 255, 0.25)"
              />
            </marker>
          </defs>

          {CONNECTORS.map((conn) => (
            <g key={conn.id}>
              <path
                d={conn.d}
                fill="none"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1.25"
                strokeDasharray={conn.dashed ? "4 6" : undefined}
                markerMid="url(#n8n-bg-arrow)"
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
                    values="0;0.95;0.95;0"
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

        {NODES.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: node.top }}
            >
              <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D0A3B]/65 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                    node.accent
                      ? "bg-[#E62E2D]/25 text-[#FF6B6A]"
                      : "bg-indigo-400/20 text-indigo-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="whitespace-nowrap text-[11px] font-semibold text-white/80">
                  {node.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Soft center vignette so centered hero text stays razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 72% at 50% 54%, rgba(13, 10, 59, 0.78) 0%, rgba(13, 10, 59, 0.35) 62%, transparent 100%)",
        }}
      />
    </div>
  );
}
