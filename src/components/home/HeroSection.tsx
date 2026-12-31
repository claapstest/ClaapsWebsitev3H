import Link from "next/link";
import {
  ArrowRight,
  Bot,
  PhoneCall,
  SearchCheck,
  TrendingUp,
  Workflow,
} from "lucide-react";
import { OperationsConsole } from "@/components/home/OperationsConsole";
import { RibbonWaveHorizon } from "@/components/ui/RibbonWaveHorizon";

const trustCapabilities = [
  {
    label: "Voice Agents",
    icon: PhoneCall,
    href: "/ai-solutions?category=AI+Calling+%2F+Voice+Agents",
  },
  {
    label: "AI Chatbots",
    icon: Bot,
    href: "/ai-solutions?category=AI+Chatbots",
  },
  {
    label: "RAG Knowledge Search",
    icon: SearchCheck,
    href: "/ai-solutions?category=RAG+%26+Enterprise+Knowledge+Search",
  },
  {
    label: "Workflow Automation",
    icon: Workflow,
    href: "/ai-solutions?category=AI+Workflow+Automation",
  },
  {
    label: "Predictive Analytics",
    icon: TrendingUp,
    href: "/ai-solutions?category=Predictive+Analytics",
  },
];

export function HeroSection() {
  return (
    <section className="relative overflow-x-clip bg-[#F1F4FB] pb-14 sm:pb-18 lg:pb-20">
      {/* Full-width atmospheric CLAAPS deep navy/indigo gradient mesh */}
      <div className="relative overflow-hidden bg-[#0D0A3B] pb-24 pt-24 sm:pb-28 sm:pt-28 lg:pb-32 lg:pt-28 xl:pt-32">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(56, 48, 163, 0.78), transparent 65%), radial-gradient(ellipse 55% 45% at 85% 22%, rgba(230, 46, 45, 0.2), transparent 60%), radial-gradient(ellipse 65% 55% at 12% 78%, rgba(27, 20, 100, 0.9), transparent 65%), linear-gradient(180deg, #0D0A3B 0%, #1B1464 58%, #161052 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)",
          }}
          aria-hidden="true"
        />
        <RibbonWaveHorizon />

        <div className="container-page relative z-10 flex flex-col items-center text-center">
          {/* Pill announcement badge — SSR visible immediately */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-brand-accent" aria-hidden="true" />
              CLAAPS AI Solutions &middot; Enterprise-Ready
            </span>
          </div>

          {/* Centered headline — SSR visible immediately */}
          <h1 className="mt-5 max-w-5xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-[3.75rem] xl:leading-[1.06]">
            Practical AI.{" "}
            <span className="text-white/90">Built for real business impact.</span>
          </h1>

          {/* Centered short subheadline — SSR visible immediately */}
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/85 sm:text-lg">
            Deploy AI calling agents, citation-backed knowledge search, smart
            chatbots, and automated workflows with full data ownership and zero
            unnecessary vendor lock-in.
          </p>

          {/* Two centered CTAs — SSR visible immediately */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-control bg-brand-accent px-6 py-3 text-base font-semibold text-white shadow-elevated transition-colors hover:bg-brand-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Request a Demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/ai-solutions"
              className="inline-flex items-center justify-center gap-2 rounded-control border border-white/25 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Explore AI Solutions
            </Link>
          </div>

          {/* Standout clickable 5 core AI capability glass cards — SSR visible immediately */}
          <div className="mt-12 w-full border-t border-white/15 pt-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
              Core AI Capabilities &middot; Click to Explore
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {trustCapabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E62E2D]/70 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E62E2D]/20 text-[#FF5A59] transition-colors group-hover:bg-[#E62E2D]/35">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Wide interactive product/UI preview card — SSR visible immediately */}
      <div className="container-page relative z-20 -mt-16 sm:-mt-20 lg:-mt-24">
        <OperationsConsole />
      </div>
    </section>
  );
}
