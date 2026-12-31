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

  const logoSrc =
    variant === "light"
      ? "/brand/claaps-logo-light.png"
      : "/brand/claaps-logo.png";

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt="CLAAPS Technology & Services"
        className={`${heightClass} w-auto max-w-none object-contain`}
      />
    </span>
  );
}
