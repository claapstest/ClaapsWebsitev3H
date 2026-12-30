import type { Metadata } from "next";
import { Suspense } from "react";
import { getSolutionCategories, solutions } from "@/content/solutions";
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
      <section className="relative overflow-hidden bg-[#0D0A3B] py-12 text-white sm:py-16">
        <HeroAtmosphere />
        <div className="container-page relative z-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-4 lg:col-span-6">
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
            <div className="lg:col-span-6">
              <N8nAutomationStrip />
            </div>
          </div>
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
