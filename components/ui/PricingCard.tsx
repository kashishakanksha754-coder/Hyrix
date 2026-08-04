import { Check } from "lucide-react";

type PricingCardProps = {
  name: string;
  price: string;
  cadence: string;
  tagline: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
};

export function PricingCard({
  name,
  price,
  cadence,
  tagline,
  features,
  cta,
  highlighted = false,
}: PricingCardProps) {
  return (
    <div
      className={`relative flex flex-col gap-6 rounded-card p-7 ${
        highlighted
          ? "border-2 border-orange bg-navy-900 text-white shadow-softLg"
          : "border border-surface-border bg-white text-navy-900 shadow-soft"
      }`}
    >
      {highlighted && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-orange px-4 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          Most Popular
        </span>
      )}

      <div>
        <h3 className={`text-lg font-semibold ${highlighted ? "text-white" : "text-navy-900"}`}>
          {name}
        </h3>
        <p className={`mt-1 text-sm ${highlighted ? "text-white/60" : "text-navy-500"}`}>
          {tagline}
        </p>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight">{price}</span>
        <span className={`text-sm ${highlighted ? "text-white/55" : "text-navy-500"}`}>
          {cadence}
        </span>
      </div>

      <a
        href="#contact"
        className={highlighted ? "btn-primary w-full" : "btn-secondary w-full"}
      >
        {cta}
      </a>

      <ul className="flex flex-col gap-3">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm">
            <Check
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                highlighted ? "text-orange-light" : "text-orange-dark"
              }`}
              strokeWidth={2.5}
            />
            <span className={highlighted ? "text-white/80" : "text-navy-600"}>{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
