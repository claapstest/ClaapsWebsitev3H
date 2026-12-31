import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { products } from "@/content/products";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { PageHero } from "@/components/ui/PageHero";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore CLAAPS Technology & Services AI products including Calling AI Agent and CLAAPS Recruit AI.",
};

export default function ProductsPage() {
  return (
    <>
      <PageHero
        eyebrow="CLAAPS Products"
        title="Focused AI products built for practical operations"
        description="Purpose-built product accelerators from CLAAPS Technology & Services — clean architecture, human-in-the-loop controls, and full client ownership."
      />

      <section className="bg-[#F1F4FB] py-14 sm:py-16 lg:py-20">
        <div className="container-page space-y-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Draft / Illustrative Product Entries:</strong> Product
              specifications and outcome targets below are templates pending
              team leader sign-off prior to launch.
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {products.map((product) => (
              <article
                key={product.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-elevated"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageSrc}
                    alt={product.imageAlt}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A3B]/60 via-transparent to-transparent" />
                  <div className="absolute right-4 top-4">
                    <Badge tone="neutral" className="bg-white/95 shadow-sm">
                      {product.status}
                    </Badge>
                  </div>
                  <div className="absolute bottom-4 left-4 flex items-center gap-2.5 text-white">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E62E2D] text-white shadow-sm">
                      <DynamicIcon name={product.iconName} className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/95">
                      {product.category}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <h2 className="text-2xl font-bold text-[#0D0A3B]">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-brand-accent">
                    {product.tagline}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {product.summary}
                  </p>

                  <ul className="mt-5 flex-1 space-y-2.5">
                    {product.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-ink-secondary"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E62E2D]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5">
                    {product.outcomes.map((outcome) => (
                      <div key={outcome.label}>
                        <p className="text-sm font-bold text-[#0D0A3B]">
                          {outcome.value}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {outcome.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                    <LinkButton href="/contact" variant="accent" size="sm">
                      Request a Demo
                      <ArrowRight className="h-4 w-4" />
                    </LinkButton>
                    <Link
                      href={`/ai-solutions/${product.relatedSolutionSlug}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D0A3B] transition-colors hover:text-[#E62E2D]"
                    >
                      Related solution
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
