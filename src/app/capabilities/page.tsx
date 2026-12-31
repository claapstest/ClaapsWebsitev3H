import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { capabilities } from "@/content/capabilities";
import { Badge } from "@/components/ui/Badge";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { PageHero } from "@/components/ui/PageHero";
import { CtaBand } from "@/components/home/CtaBand";

export const metadata: Metadata = {
  title: "Capabilities",
  description:
    "Engineering, data pipelines, systems integration, security governance, and delivery capabilities at CLAAPS Technology & Services.",
};

export default function CapabilitiesPage() {
  return (
    <>
      <PageHero
        eyebrow="Technical Capabilities"
        title="Disciplined engineering across AI, data, and web"
        description="We combine applied AI expertise with rock-solid software fundamentals so solutions remain fast, secure, and straightforward for your team to maintain."
      />

      <section className="bg-surface-muted pb-14 pt-10 sm:pb-16 sm:pt-12 lg:pt-0">
        <div className="container-page relative z-10 grid gap-6 md:grid-cols-2 lg:-mt-14">
          {capabilities.map((cap) => (
            <article
              key={cap.id}
              className="flex flex-col rounded-card border border-line bg-white p-6 shadow-card sm:p-8"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/8 text-brand-primary">
                  <DynamicIcon name={cap.iconName} className="h-5 w-5" />
                </span>
                <h2 className="text-xl font-bold text-brand-primary">{cap.title}</h2>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                {cap.summary}
              </p>

              <ul className="mt-5 flex-1 space-y-2.5">
                {cap.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-ink-secondary"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-1.5 border-t border-line pt-4">
                {cap.technologies.map((tech) => (
                  <Badge key={tech} tone="neutral">
                    {tech}
                  </Badge>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
