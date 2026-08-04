import { Reveal } from "./Reveal";

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  dark?: boolean;
};

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  dark = false,
}: SectionHeadingProps) {
  const alignCls = align === "center" ? "items-center text-center mx-auto" : "items-start text-left";

  return (
    <Reveal>
      <div className={`flex max-w-2xl flex-col gap-4 ${alignCls}`}>
        <span
          className={`text-xs font-bold uppercase tracking-[0.14em] ${
            dark ? "text-orange-light" : "text-orange-dark"
          }`}
        >
          {eyebrow}
        </span>
        <h2
          className={`text-3xl font-bold tracking-tight sm:text-4xl ${
            dark ? "text-white" : "text-navy-900"
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`text-base leading-relaxed sm:text-lg ${
              dark ? "text-white/65" : "text-navy-600"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </Reveal>
  );
}
