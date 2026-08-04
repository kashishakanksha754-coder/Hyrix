import { SectionHeading } from "@/components/ui/SectionHeading";
import { MetricCard } from "@/components/ui/MetricCard";
import { Reveal } from "@/components/ui/Reveal";

const METRICS = [
  {
    value: "Several hrs.",
    description: "Recruiter time spent reading resumes per open role",
  },
  {
    value: "More than a month",
    description: "Average time-to-hire — top candidates drop off every day",
  },
  {
    value: "60%",
    description: "Of applicants never hear back, hurting your employer brand",
  },
  {
    value: "Much slower",
    description: "Manual screening is so much slower than AI-assisted screening",
  },
];

export function Problem() {
  return (
    <section className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="The Problem"
          title="Hiring is broken at volume."
          subtitle="Bottlenecks pile up. Good candidates leave. Time disappears."
        />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((m, i) => (
            <Reveal key={m.value} delay={i * 0.06}>
              <MetricCard value={m.value} description={m.description} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
