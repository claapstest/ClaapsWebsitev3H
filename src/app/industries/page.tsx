import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { industries } from "@/content/capabilities";
import { getSolutionBySlug } from "@/content/solutions";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { PageHero } from "@/components/ui/PageHero";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "Industries",
  description:
    "How CLAAPS Technology & Services serves Finance, Manufacturing, Healthcare, Retail, Logistics, and Enterprise SaaS organizations.",
};

export default function IndustriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Industries We Serve"
        title="Tailored automation for real-world sector workflows"
        description="Different industries face distinct document formats, compliance constraints, and operational bottlenecks. We adapt proven building blocks to match your domain."
      />

      <section className="bg-surface-muted pb-14 pt-10 sm:pb-16 sm:pt-12 lg:pt-0">
        <div className="container-page relative z-10 grid gap-6 lg:-mt-14 lg:grid-cols-2">
          {industries.map((industry) => (
            <article
              key={industry.id}
              className="flex flex-col rounded-card border border-line bg-white p-6 shadow-card sm:p-8"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary text-white">
                  <DynamicIcon name={industry.iconName} className="h-5 w-5" />
                </span>
                <h2 className="text-xl font-bold text-brand-primary">
                  {industry.name}
                </h2>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                {industry.summary}
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    Typical Challenges
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-sm text-ink-secondary">
                    {industry.challenges.map((c) => (
                      <li key={c} className="leading-snug">
                        &bull; {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    Target Outcomes
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {industry.outcomes.map((o) => (
                      <li
                        key={o}
                        className="flex items-start gap-2 text-sm leading-snug text-ink-secondary"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
                {industry.recommendedSlugs.map((slug) => {
                  const sol = getSolutionBySlug(slug);
                  if (!sol) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/ai-solutions/${slug}`}
                      className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface-muted px-3 py-1 text-xs font-semibold text-brand-primary transition-colors hover:border-brand-primary hover:bg-brand-primary/5"
                    >
                      {sol.shortTitle}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
