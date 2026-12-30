import type { CSSProperties } from "react";
import {
  BookOpen,
  Brain,
  Code2,
  Database,
  GitFork,
  Globe,
  Share2,
  TrendingUp,
  User,
  Workflow,
} from "lucide-react";

interface ConnectorSpec {
  id: string;
  d: string;
  color: string;
  duration: string;
  delay: string;
  dashed?: boolean;
}

// 1200x400 architecture layout framing the centered hero text:
// Top row (y=46): User Request -> Validation & Routing -> CLAAPS AI Agent -> Business Output
// Middle row (y=286): Knowledge | Prompt Logic | API Calls
// Bottom row (y=354): Webhooks | Automation | APIs | Database
const CONNECTORS: ConnectorSpec[] = [
  // Top horizontal flow (y=38)
  {
    id: "req-to-val",
    d: "M 135 38 L 335 38",
    color: "#818CF8",
    duration: "2.4s",
    delay: "0s",
  },
  {
    id: "val-to-agent",
    d: "M 335 38 L 600 38",
    color: "#E62E2D",
    duration: "2.6s",
    delay: "0.4s",
  },
  {
    id: "agent-to-output",
    d: "M 600 38 L 1045 38",
    color: "#818CF8",
    duration: "3.0s",
    delay: "0.9s",
  },
  // CLAAPS AI Agent (600, 38) down around center text -> Middle row (y=298)
  {
    id: "agent-to-knowledge",
    d: "M 600 38 C 420 70, 220 135, 240 298",
    color: "#818CF8",
    duration: "3.8s",
    delay: "0.5s",
    dashed: true,
  },
  {
    id: "agent-to-prompt",
    d: "M 600 38 C 490 120, 490 225, 600 298",
    color: "#E62E2D",
    duration: "3.6s",
    delay: "1.0s",
    dashed: true,
  },
  {
    id: "agent-to-apicalls",
    d: "M 600 38 C 780 70, 980 135, 960 298",
    color: "#818CF8",
    duration: "3.8s",
    delay: "1.4s",
    dashed: true,
  },
  // Middle row -> Bottom integration bar (y=360)
  {
    id: "knowledge-to-webhooks",
    d: "M 240 298 L 240 360",
    color: "#818CF8",
    duration: "2.2s",
    delay: "1.2s",
  },
  {
    id: "prompt-to-automation",
    d: "M 600 298 C 540 326, 480 336, 480 360",
    color: "#E62E2D",
    duration: "2.4s",
    delay: "1.6s",
  },
  {
    id: "prompt-to-apis",
    d: "M 600 298 C 660 326, 720 336, 720 360",
    color: "#818CF8",
    duration: "2.4s",
    delay: "1.9s",
  },
  {
    id: "apicalls-to-db",
    d: "M 960 298 L 960 360",
    color: "#E62E2D",
    duration: "2.2s",
    delay: "2.1s",
  },
];

interface NodeSpec {
  label: string;
  icon: typeof User;
  left: string;
  accent: boolean;
  glowDuration: string;
  glowDelay: string;
}

const TOP_NODES: NodeSpec[] = [
  {
    label: "User Request",
    icon: User,
    left: "11.25%",
    accent: false,
    glowDuration: "2.4s",
    glowDelay: "0s",
  },
  {
    label: "Validation & Routing",
    icon: GitFork,
    left: "27.9%",
    accent: true,
    glowDuration: "2.4s",
    glowDelay: "0s",
  },
  {
    label: "Business Output",
    icon: TrendingUp,
    left: "87.1%",
    accent: false,
    glowDuration: "3.0s",
    glowDelay: "0.9s",
  },
];

const MIDDLE_NODES: NodeSpec[] = [
  {
    label: "Knowledge",
    icon: BookOpen,
    left: "20%",
    accent: false,
    glowDuration: "3.8s",
    glowDelay: "0.5s",
  },
  {
    label: "Prompt Logic",
    icon: Brain,
    left: "50%",
    accent: true,
    glowDuration: "3.6s",
    glowDelay: "1.0s",
  },
  {
    label: "API Calls",
    icon: Code2,
    left: "80%",
    accent: false,
    glowDuration: "3.8s",
    glowDelay: "1.4s",
  },
];

const BOTTOM_NODES: NodeSpec[] = [
  {
    label: "Webhooks",
    icon: Share2,
    left: "20%",
    accent: true,
    glowDuration: "2.2s",
    glowDelay: "1.2s",
  },
  {
    label: "Automation",
    icon: Workflow,
    left: "40%",
    accent: false,
    glowDuration: "2.4s",
    glowDelay: "1.6s",
  },
  {
    label: "APIs",
    icon: Globe,
    left: "60%",
    accent: false,
    glowDuration: "2.4s",
    glowDelay: "1.9s",
  },
  {
    label: "Database",
    icon: Database,
    left: "80%",
    accent: true,
    glowDuration: "2.2s",
    glowDelay: "2.1s",
  },
];

function nodeGlowStyle(
  accent: boolean,
  duration: string,
  delay: string
): CSSProperties {
  return {
    "--glow-duration": duration,
    "--glow-delay": delay,
    "--glow-shadow": accent
      ? "rgba(230, 46, 45, 0.6)"
      : "rgba(129, 140, 248, 0.58)",
    background: accent
      ? "linear-gradient(135deg, #E62E2D 0%, #FF6B6A 45%, #818CF8 100%)"
      : "linear-gradient(135deg, #818CF8 0%, #38BDF8 50%, #E62E2D 100%)",
  } as CSSProperties;
}

/**
 * Ambient, non-interactive CLAAPS AI Agent Workflow Architecture blended
 * directly into the dark navy AI Solutions hero background.
 */
export function N8nAutomationStrip() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] hidden overflow-hidden select-none md:block"
    >
      <div className="relative mx-auto h-full w-full max-w-[1440px] opacity-75">
        <svg
          viewBox="0 0 1200 400"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <marker
              id="claaps-bg-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto"
            >
              <path
                d="M 1 1.5 L 8 5 L 1 8.5 L 3 5 Z"
                fill="rgba(255, 255, 255, 0.28)"
              />
            </marker>
          </defs>

          {/* Subtle dashed container around bottom integration row */}
          <rect
            x="160"
            y="330"
            width="880"
            height="58"
            rx="14"
            fill="rgba(255, 255, 255, 0.02)"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1.2"
            strokeDasharray="5 5"
            vectorEffect="nonScalingStroke"
          />

          {CONNECTORS.map((conn) => (
            <g key={conn.id}>
              <path
                d={conn.d}
                fill="none"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1.25"
                strokeDasharray={conn.dashed ? "4 6" : undefined}
                markerMid="url(#claaps-bg-arrow)"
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

        {/* Top Row: User Request, Validation & Routing, Business Output */}
        {TOP_NODES.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: "9.5%" }}
            >
              <div className="relative rounded-xl p-[1.5px]">
                <span
                  aria-hidden="true"
                  className="claaps-node-glow-outline pointer-events-none absolute inset-0 rounded-xl"
                  style={nodeGlowStyle(node.accent, node.glowDuration, node.glowDelay)}
                />
                <div className="relative flex items-center gap-1.5 rounded-[10.5px] bg-[#0D0A3B]/90 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                      node.accent
                        ? "bg-[#E62E2D]/25 text-[#FF6B6A]"
                        : "bg-indigo-400/20 text-indigo-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold text-white/85">
                    {node.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Central Hub Node: CLAAPS AI Agent with CLAAPS Logo */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "50%", top: "9.5%" }}
        >
          <div className="relative rounded-xl p-[1.5px]">
            <span
              aria-hidden="true"
              className="claaps-node-glow-outline pointer-events-none absolute inset-0 rounded-xl"
              style={nodeGlowStyle(true, "2.6s", "0.4s")}
            />
            <div className="relative flex items-center gap-2 rounded-[10.5px] bg-[#140F52]/95 px-3 py-1.5 shadow-md backdrop-blur-md">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/claaps-icon.png"
                  alt="CLAAPS"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="whitespace-nowrap text-xs font-bold tracking-tight text-white">
                CLAAPS AI Agent
              </span>
            </div>
          </div>
        </div>

        {/* Middle Row: Knowledge, Prompt Logic, API Calls */}
        {MIDDLE_NODES.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: "74.5%" }}
            >
              <div className="relative rounded-xl p-[1.5px]">
                <span
                  aria-hidden="true"
                  className="claaps-node-glow-outline pointer-events-none absolute inset-0 rounded-xl"
                  style={nodeGlowStyle(node.accent, node.glowDuration, node.glowDelay)}
                />
                <div className="relative flex items-center gap-1.5 rounded-[10.5px] bg-[#0D0A3B]/90 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                      node.accent
                        ? "bg-[#E62E2D]/25 text-[#FF6B6A]"
                        : "bg-indigo-400/20 text-indigo-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold text-white/85">
                    {node.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Bottom Row: Webhooks, Automation, APIs, Database */}
        {BOTTOM_NODES.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: node.left, top: "90%" }}
            >
              <div className="relative rounded-xl p-[1.5px]">
                <span
                  aria-hidden="true"
                  className="claaps-node-glow-outline pointer-events-none absolute inset-0 rounded-xl"
                  style={nodeGlowStyle(node.accent, node.glowDuration, node.glowDelay)}
                />
                <div className="relative flex items-center gap-1.5 rounded-[10.5px] bg-[#0D0A3B]/90 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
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
            </div>
          );
        })}
      </div>

      {/* Soft center vignette so centered hero text stays razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 42% at 50% 39%, rgba(13, 10, 59, 0.8) 0%, rgba(13, 10, 59, 0.3) 65%, transparent 100%)",
        }}
      />
    </div>
  );
}
