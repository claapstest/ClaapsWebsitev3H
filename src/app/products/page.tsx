import type { Metadata } from "next";
import { Suspense } from "react";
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
        <div className="container-page relative z-10 lg:-mt-14">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card sm:p-8 lg:p-10">
            <Suspense
              fallback={
                <div className="rounded-card border border-line bg-surface-muted p-8 text-sm text-ink-muted">
                  Loading interactive product previews...
                </div>
              }
            >
              <AppDemoShowcase showProductDetail />
            </Suspense>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
