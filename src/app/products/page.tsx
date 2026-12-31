import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { products } from "@/content/products";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { PageHero } from "@/components/ui/PageHero";
import { AppDemoShowcase } from "@/components/demos/AppDemoShowcase";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore CLAAPS Technology & Services AI products including ASK Veyra, Calling AI Agent, and CLAAPS Recruit AI.",
};

export default function ProductsPage() {
  return (
    <>
      <PageHero
        eyebrow="CLAAPS Products"
        title="Focused AI products built for practical operations"
        description="Purpose-built product accelerators from CLAAPS Technology & Services — clean architecture, human-in-the-loop controls, and full client ownership."
      />

      <section className="bg-[#F1F4FB] pb-14 pt-10 sm:pb-16 sm:pt-12 lg:pt-0">
        <div className="container-page relative z-10 space-y-8 lg:-mt-14">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Draft / Illustrative Product Entries:</strong> Product
              specifications and outcome targets below are templates pending
              team leader sign-off prior to launch.
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {products.map((product) => (
              <article
                key={product.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-elevated"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageSrc}
                    alt={product.imageAlt}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A3B]/65 via-transparent to-transparent" />
                  <div className="absolute right-3 top-3">
                    <Badge tone="neutral" className="bg-white/95 shadow-sm">
                      {product.status}
                    </Badge>
                  </div>
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E2D] text-white shadow-sm">
                      <DynamicIcon name={product.iconName} className="h-4 w-4" />
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/95">
                      {product.category}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-xl font-bold text-[#0D0A3B]">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-brand-accent">
                    {product.tagline}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                    {product.summary}
                  </p>

                  <ul className="mt-4 flex-1 space-y-2">
                    {product.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs text-ink-secondary sm:text-sm"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E62E2D]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4">
                    {product.outcomes.map((outcome) => (
                      <div key={outcome.label}>
                        <p className="text-xs font-bold text-[#0D0A3B] sm:text-sm">
                          {outcome.value}
                        </p>
                        <p className="text-[10px] text-ink-muted">
                          {outcome.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                    <LinkButton href="/contact" variant="accent" size="sm">
                      Request a Demo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </LinkButton>
                    <Link
                      href={`?demo=${product.demoId}#app-demos`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D0A3B] transition-colors hover:text-[#E62E2D]"
                    >
                      Try preview
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200/80 bg-white py-14 sm:py-16">
        <div className="container-page">
          <Suspense
            fallback={
              <div className="rounded-card border border-line bg-surface-muted p-8 text-sm text-ink-muted">
                Loading interactive product previews...
              </div>
            }
          >
            <AppDemoShowcase />
          </Suspense>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
