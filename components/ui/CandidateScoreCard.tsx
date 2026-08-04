import { Star } from "lucide-react";

type CandidateScoreCardProps = {
  recommended?: boolean;
};

const SUBSCORES = [
  { label: "CV Match", value: 91 },
  { label: "AI Interview", value: 84 },
  { label: "Assessment", value: 88 },
];

export function CandidateScoreCard({ recommended = false }: CandidateScoreCardProps) {
  return (
    <div className="card-base flex flex-col gap-5 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-navy-900">Arjun M.</p>
          {recommended && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-orange-dark">
              <Star className="h-3.5 w-3.5 fill-orange-dark text-orange-dark" />
              Hyrix recommended
            </p>
          )}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-navy-900">92</span>
          <span className="text-sm text-navy-400">/100</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {SUBSCORES.map((s) => (
          <div key={s.label}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-navy-500">{s.label}</span>
              <span className="font-semibold text-navy-800">{s.value}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-orange"
                style={{ width: `${s.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
