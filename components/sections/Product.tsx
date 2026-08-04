import { SectionHeading } from "@/components/ui/SectionHeading";
import { CandidateScoreCard } from "@/components/ui/CandidateScoreCard";
import { Reveal } from "@/components/ui/Reveal";

const STAGES = [
  { step: "01", name: "Job Post", count: 140, unit: "sourced" },
  { step: "02", name: "Resume parsed", count: 80, unit: "parsed" },
  { step: "03", name: "AI Screening call", count: 60, unit: "completed" },
  { step: "04", name: "Assessment", count: 40, unit: "completed" },
  { step: "05", name: "AI Interview", count: 30, unit: "completed" },
  { step: "06", name: "Verified Shortlist", count: 9, unit: "shortlisted" },
  { step: "07", name: "Offer Letter", count: 3, unit: "sent" },
];

const MAX = STAGES[0].count;

export function Product() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading eyebrow="The Product" title="Inside the pipeline." />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal>
            <div className="card-base p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-surface-border pb-5">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900">
                    Senior Backend Engineer
                  </h3>
                  <p className="text-sm text-navy-500">Vacancies · 3</p>
                </div>
                <span className="rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold text-navy-700">
                  140 candidates
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-4">
                {STAGES.map((s) => (
                  <div key={s.step} className="flex items-center gap-4">
                    <span className="w-7 shrink-0 text-xs font-bold text-navy-400">
                      {s.step}
                    </span>
                    <span className="w-40 shrink-0 text-sm font-medium text-navy-800 sm:w-48">
                      {s.name}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange to-orange-light"
                        style={{ width: `${(s.count / MAX) * 100}%` }}
                      />
                    </div>
                    <span className="w-24 shrink-0 text-right text-sm text-navy-500">
                      {s.count} {s.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <CandidateScoreCard recommended />
          </Reveal>
        </div>

        <p className="mt-6 text-center text-xs text-navy-400">
          Product prototype — screens shown reflect the live pipeline.
        </p>
      </div>
    </section>
  );
}
