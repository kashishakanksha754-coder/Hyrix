import type { LucideIcon } from "lucide-react";

type FeatureCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="card-base flex flex-col gap-4 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-softLg">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-btn bg-navy-900/5 text-navy-800">
        <Icon className="h-5 w-5" strokeWidth={2.2} />
      </div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="text-sm leading-relaxed text-navy-500">{description}</p>
    </div>
  );
}
