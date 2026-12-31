interface BrandLogoProps {
  variant?: "dark" | "light";
  size?: "header" | "footer";
  className?: string;
}

export function BrandLogo({
  variant = "dark",
  size = "header",
  className = "",
}: BrandLogoProps) {
  const heightClass = size === "footer" ? "h-9" : "h-8";

  return (
    <span
      className={`inline-flex shrink-0 items-center ${
        variant === "light"
          ? "rounded-xl border border-white/20 bg-gradient-to-r from-[#EEF2FF]/95 via-[#F8FAFC]/95 to-[#EEF2FF]/95 px-2.5 py-1 shadow-[0_2px_10px_rgba(0,0,0,0.22)] backdrop-blur-sm"
          : ""
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/claaps-logo.png"
        alt="CLAAPS Technology & Services"
        className={`${heightClass} w-auto max-w-none object-contain`}
      />
    </span>
  );
}
