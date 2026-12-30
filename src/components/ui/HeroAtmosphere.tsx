import { RibbonWaveHorizon } from "@/components/ui/RibbonWaveHorizon";

interface HeroAtmosphereProps {
  withWave?: boolean;
}

/**
 * Shared deep-navy/indigo gradient mesh and subtle grid overlay matching the Home hero.
 */
export function HeroAtmosphere({ withWave = true }: HeroAtmosphereProps) {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(56, 48, 163, 0.78), transparent 65%), radial-gradient(ellipse 55% 45% at 85% 22%, rgba(230, 46, 45, 0.2), transparent 60%), radial-gradient(ellipse 65% 55% at 12% 78%, rgba(27, 20, 100, 0.9), transparent 65%), linear-gradient(180deg, #0D0A3B 0%, #1B1464 58%, #161052 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)",
        }}
        aria-hidden="true"
      />
      {withWave ? <RibbonWaveHorizon /> : null}
    </>
  );
}
