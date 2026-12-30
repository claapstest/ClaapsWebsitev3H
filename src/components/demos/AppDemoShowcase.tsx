"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { APP_DEMOS, type AppDemoId, type AppDemoMeta } from "@/content/appDemos";
import { AskVeyraDemo } from "@/components/demos/AskVeyraDemo";
import { CallingAiAgentDemo } from "@/components/demos/CallingAiAgentDemo";
import { ClaapsRecruitAiDemo } from "@/components/demos/ClaapsRecruitAiDemo";

function AppIcon({
  name,
  className,
}: {
  name: AppDemoMeta["iconName"];
  className?: string;
}) {
  switch (name) {
    case "ShieldCheck":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "PhoneCall":
      return <PhoneCall className={className} aria-hidden="true" />;
    case "Users":
      return <Users className={className} aria-hidden="true" />;
  }
}

function isValidDemoId(value: string | null): value is AppDemoId {
  return (
    value === "ask-veyra" ||
    value === "calling-ai-agent" ||
    value === "claaps-recruit-ai"
  );
}

export function AppDemoShowcase() {
  const searchParams = useSearchParams();
  const [activeId, setActiveId] = useState<AppDemoId>("ask-veyra");

  useEffect(() => {
    const param = searchParams.get("demo");
    if (isValidDemoId(param)) {
      setActiveId(param);
    }
  }, [searchParams]);

  const activeDemo =
    APP_DEMOS.find((item) => item.id === activeId) || APP_DEMOS[0];

  return (
    <div id="app-demos" className="scroll-mt-24 space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E62E2D]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E62E2D]" />
            Interactive Application Previews
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[#0D0A3B] sm:text-4xl">
            Try our flagship AI applications
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Explore interactive browser previews powered by illustrative sample
            data—no login, no external API calls, and zero cost.
          </p>
        </div>

        <Link
          href="/contact"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#E62E2D] to-[#1B1464] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
        >
          Request a Live Walkthrough
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 3 Flagship App Selector Tabs */}
      <div
        className="grid gap-3 md:grid-cols-3"
        role="tablist"
        aria-label="CLAAPS AI Application Demos"
      >
        {APP_DEMOS.map((demo) => {
          const isActive = demo.id === activeId;
          return (
            <button
              key={demo.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(demo.id)}
              className={`group flex flex-col rounded-xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464] ${
                isActive
                  ? "border-[#1B1464] bg-gradient-to-r from-[#0D0A3B] via-[#1B1464] to-[#2D248A] text-white shadow-lg"
                  : "border-slate-200 bg-white text-slate-900 shadow-sm hover:border-[#1B1464]/40 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    isActive
                      ? "bg-[#E62E2D] text-white"
                      : "bg-[#EEF2FF] text-[#1B1464] group-hover:bg-[#1B1464] group-hover:text-white"
                  }`}
                >
                  <AppIcon name={demo.iconName} className="h-4 w-4" />
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isActive
                      ? "bg-white/15 text-white/95"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {demo.category}
                </span>
              </div>
              <p
                className={`mt-3 text-base font-bold ${
                  isActive ? "text-white" : "text-[#0D0A3B]"
                }`}
              >
                {demo.name}
              </p>
              <p
                className={`mt-1 text-xs leading-snug ${
                  isActive ? "text-white/80" : "text-slate-600"
                }`}
              >
                {demo.tagline}
              </p>
            </button>
          );
        })}
      </div>

      {/* Browser-Framed Interactive Preview Window */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated ring-1 ring-[#1B1464]/5">
        {/* Browser Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E62E2D]/85" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" aria-hidden="true" />
            <span className="ml-2 hidden rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-500 sm:inline-block">
              https://{activeDemo.urlPath}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1464]/15 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1B1464]">
            <Sparkles className="h-3 w-3 text-[#E62E2D]" aria-hidden="true" />
            Interactive Preview &middot; Sample Data
          </span>
        </div>

        {/* Active Interactive Simulation */}
        <div className="bg-[#F8FAFC] p-4 sm:p-6">
          {activeId === "ask-veyra" ? <AskVeyraDemo /> : null}
          {activeId === "calling-ai-agent" ? <CallingAiAgentDemo /> : null}
          {activeId === "claaps-recruit-ai" ? <ClaapsRecruitAiDemo /> : null}
        </div>

        {/* Bottom Summary & CTA Strip */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 bg-white px-4 py-4 sm:px-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <p className="text-sm font-bold text-[#0D0A3B]">
              About {activeDemo.name}
            </p>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {activeDemo.summary}
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
              {activeDemo.highlights.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
                >
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-[#E62E2D]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1B1464] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0D0A3B] sm:text-sm"
          >
            Book a Demo for {activeDemo.name}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
