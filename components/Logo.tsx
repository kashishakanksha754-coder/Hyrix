import { HyrixMark } from "./HyrixMark";

type LogoProps = {
  variant?: "dark" | "light";
  className?: string;
  iconClassName?: string;
  showWordmark?: boolean;
};

/**
 * Full lockup: icon mark + "HYRIX" wordmark. "dark" variant is navy text
 * for light backgrounds (nav); "light" is white text for navy backgrounds
 * (footer, closing CTA), matching the brochure's final-page treatment.
 */
export function Logo({
  variant = "dark",
  className,
  iconClassName = "h-9 w-9",
  showWordmark = true,
}: LogoProps) {
  const textColor = variant === "light" ? "text-white" : "text-navy-800";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <HyrixMark className={iconClassName} />
      {showWordmark && (
        <span className={`text-xl font-bold tracking-tight ${textColor}`}>
          HYRI<span className="text-orange">X</span>
        </span>
      )}
    </span>
  );
}
