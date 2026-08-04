type PipelineStepProps = {
  step: number;
  label: string;
  title: string;
  description: string;
};

export function PipelineStep({ step, label, title, description }: PipelineStepProps) {
  return (
    <div className="relative flex flex-col gap-3 rounded-card border border-surface-border bg-white p-6 shadow-soft">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">
          {step}
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-orange-dark">
          {label}
        </span>
      </div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="text-sm leading-relaxed text-navy-500">{description}</p>
    </div>
  );
}
