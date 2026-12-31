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
          ? "rounded-lg border border-white/15 bg-[#E8ECFA]/90 px-2.5 py-1 shadow-sm backdrop-blur-sm"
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
