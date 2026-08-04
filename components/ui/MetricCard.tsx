type MetricCardProps = {
  value: string;
  description: string;
};

export function MetricCard({ value, description }: MetricCardProps) {
  return (
    <div className="card-base flex flex-col gap-2 p-6">
      <div className="text-2xl font-bold tracking-tight text-orange-dark sm:text-3xl">
        {value}
      </div>
      <p className="text-sm leading-relaxed text-navy-600">{description}</p>
    </div>
  );
}
