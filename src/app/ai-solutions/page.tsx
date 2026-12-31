import type { Metadata } from "next";
import { Suspense } from "react";
import { getSolutionCategories, solutions } from "@/content/solutions";
import { AppDemoShowcase } from "@/components/demos/AppDemoShowcase";
import { N8nAutomationStrip } from "@/components/solutions/N8nAutomationStrip";
import { SolutionsCatalog } from "@/components/solutions/SolutionsCatalog";
import { HeroAtmosphere } from "@/components/ui/HeroAtmosphere";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "AI Solutions Catalogue",
  description:
    "Search and filter CLAAPS Technology & Services solutions across AI Calling / Voice Agents, AI Chatbots, RAG & Enterprise Knowledge Search, AI Workflow Automation, and Predictive Analytics.",
};

export default function AiSolutionsPage() {
  const categories = getSolutionCategories();

  return (
    <>
      <section className="relative z-0 flex flex-col justify-center overflow-hidden bg-[#0D0A3B] pb-32 pt-20 text-white sm:pb-40 sm:pt-24 lg:min-h-[max(480px,calc(78vh-var(--header-height)))] lg:pb-48 lg:pt-24">
        <HeroAtmosphere withWave={false} />
        <N8nAutomationStrip />
        <div className="container-page relative z-10 flex flex-col items-center text-center">
          <div className="max-w-3xl space-y-4">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
              AI Solutions Catalogue
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Practical AI solutions built to fit your workflow
            </h1>
            <p className="text-base leading-relaxed text-white/85 sm:text-lg">
              Browse and filter across our five core AI categories. Entries
              currently marked Draft or Illustrative are editable templates
              stored locally in TypeScript.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200/80 bg-white pb-14 pt-10 sm:pb-16 sm:pt-12 lg:pt-0">
        <div className="container-page relative z-10 lg:-mt-12">
          <Suspense
            fallback={
              <div className="rounded-card border border-line bg-surface-muted p-8 text-sm text-ink-muted">
                Loading interactive application previews...
              </div>
            }
          >
            <AppDemoShowcase />
          </Suspense>
        </div>
      </section>

      <section className="bg-surface-muted py-14 sm:py-16">
        <div className="container-page">
          <Suspense
            fallback={
              <div className="rounded-card border border-line bg-white p-8 text-sm text-ink-muted">
                Loading solutions catalogue...
              </div>
            }
          >
            <SolutionsCatalog solutions={solutions} categories={categories} />
          </Suspense>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
