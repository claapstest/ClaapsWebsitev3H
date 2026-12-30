import Link from "next/link";
import { ArrowRight, PhoneCall, ShieldCheck, Users } from "lucide-react";
import { APP_DEMOS, type AppDemoMeta } from "@/content/appDemos";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LinkButton } from "@/components/ui/Button";

function TeaserIcon({ name }: { name: AppDemoMeta["iconName"] }) {
  switch (name) {
    case "ShieldCheck":
      return <ShieldCheck className="h-5 w-5" aria-hidden="true" />;
    case "PhoneCall":
      return <PhoneCall className="h-5 w-5" aria-hidden="true" />;
    case "Users":
      return <Users className="h-5 w-5" aria-hidden="true" />;
  }
}

export function HomeAppDemosTeaser() {
  return (
    <section className="border-t border-slate-200/80 bg-white py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading
          eyebrow="Live App Previews"
          title="Flagship AI applications built by CLAAPS"
          description="Try interactive browser previews of ASK Veyra, Calling AI Agent, and Claaps Recruit AI using illustrative sample data—zero cost and no login required."
          action={
            <LinkButton href="/ai-solutions#app-demos" variant="secondary">
              Try All Previews
              <ArrowRight className="h-4 w-4" />
            </LinkButton>
          }
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {APP_DEMOS.map((demo) => (
            <Link
              key={demo.id}
              href={`/ai-solutions?demo=${demo.id}#app-demos`}
              className="group flex flex-col rounded-card border border-line bg-[#F8FAFC] p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B1464]/35 hover:bg-white hover:shadow-elevated"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#E62E2D] to-[#1B1464] text-white shadow-sm">
                  <TeaserIcon name={demo.iconName} />
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  Interactive Preview
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-[#0D0A3B] transition-colors group-hover:text-[#E62E2D]">
                {demo.name}
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#1B1464]">
                {demo.tagline}
              </p>
              <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-secondary">
                {demo.summary}
              </p>

              <span className="mt-5 inline-flex items-center gap-1.5 border-t border-line pt-4 text-xs font-semibold text-[#1B1464] transition-colors group-hover:text-[#E62E2D]">
                Launch interactive demo
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
