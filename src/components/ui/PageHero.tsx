import type { ReactNode } from "react";
import { HeroAtmosphere } from "@/components/ui/HeroAtmosphere";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
  children?: ReactNode;
}

/**
 * Shared deep navy atmospheric hero reusing HeroAtmosphere so header framing,
 * brand colors, and vertical height stay consistent across all routes.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  align = "left",
  children,
}: PageHeroProps) {
  const isCenter = align === "center";

  return (
    <section className="relative z-0 flex items-center overflow-hidden bg-[#0D0A3B] py-14 text-white sm:py-16 lg:min-h-[max(420px,calc(78vh-var(--header-height)))] lg:pb-28 lg:pt-20">
      <HeroAtmosphere />
      <div
        className={`container-page relative z-10 ${
          isCenter ? "flex flex-col items-center text-center" : ""
        }`}
      >
        <div className="max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full bg-brand-accent"
              aria-hidden="true"
            />
            {eyebrow}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.08]">
            {title}
          </h1>
          <p className="text-base leading-relaxed text-white/85 sm:text-lg">
            {description}
          </p>
          {children ? <div className="pt-2">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
