import type { Metadata } from "next";
import { Compass, Layers, Shield, Target } from "lucide-react";
import { HeroAtmosphere } from "@/components/ui/HeroAtmosphere";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about CLAAPS Technology & Services, our engineering principles, and our commitment to practical, zero lock-in AI solutions.",
};

const principles = [
  {
    icon: Target,
    title: "Outcome First",
    description:
      "We start with the operational bottleneck, not hype. Every sprint ties back to time saved, fewer errors, or sharper decisions.",
  },
  {
    icon: Layers,
    title: "Simple, Durable Stacks",
    description:
      "Modern TypeScript, Next.js, and open standards keep operating costs predictable and handover effortless.",
  },
  {
    icon: Shield,
    title: "Security by Default",
    description:
      "Strict schema validation, security headers, minimal data exposure, and zero hardcoded secrets from day one.",
  },
  {
    icon: Compass,
    title: "Full Client Ownership",
    description:
      "You own the code, prompts, data schemas, and documentation—no proprietary black boxes or lock-in contracts.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[#0D0A3B] py-14 text-white sm:py-18">
        <HeroAtmosphere />
        <div className="container-page relative z-10 max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
            About CLAAPS
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Engineering practical technology that teams actually trust
          </h1>
          <p className="text-base leading-relaxed text-white/85 sm:text-lg">
            CLAAPS Technology &amp; Services helps organizations turn repetitive
            manual workflows and fragmented data into dependable, well-crafted
            software systems powered by applied AI.
          </p>
        </div>
      </section>

      <section className="bg-surface-muted py-14 sm:py-18">
        <div className="container-page space-y-12">
          <div className="grid gap-8 rounded-card border border-line bg-white p-6 shadow-card sm:p-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-brand-primary">Our Mission</h2>
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
                To make high-quality AI automation and digital engineering
                accessible, transparent, and cost-effective for ambitious teams
                — without bloated retainers or fragile demos.
              </p>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-brand-primary">How We Work</h2>
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
                We operate in compact, senior-led engagements. We listen to the
                people doing the daily work, ship an inspectable prototype early,
                and stay accountable through deployment and team enablement.
              </p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-card border border-line bg-white p-6 shadow-card"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary/8 text-brand-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-brand-primary">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
