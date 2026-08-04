import { CheckCircle2, Sparkles } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";

const HR_KEEPS = [
  "Strategy & workforce planning",
  "Relationships with candidates",
  "The final hiring decision",
  "Culture & employer brand",
];

const HYRIX_TAKES = [
  "Posting to every job portal",
  "Screening every resume",
  "Skills assessments",
  "Adaptive voice interviews",
  "Scheduling & candidate replies",
  "Shortlists & draft offers",
];

export function Apprentice() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="Your AI HR Apprentice"
          title="Hyrix works alongside your HR team."
          subtitle="An always-on recruiting assistant that learns your process — and gets sharper with every hire."
        />

        <Reveal delay={0.15} className="mt-12">
          <div className="relative overflow-hidden rounded-card border border-surface-border shadow-softLg">
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="flex flex-col gap-5 bg-white p-8 sm:p-10">
                <h3 className="text-sm font-bold uppercase tracking-wide text-navy-500">
                  Your HR team keeps
                </h3>
                <ul className="flex flex-col gap-4">
                  {HR_KEEPS.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-navy-800">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-navy-700" strokeWidth={2} />
                      <span className="text-sm font-medium sm:text-base">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-5 bg-navy-900 p-8 sm:p-10">
                <h3 className="text-sm font-bold uppercase tracking-wide text-white/50">
                  Hyrix takes off your plate
                </h3>
                <ul className="flex flex-col gap-4">
                  {HYRIX_TAKES.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-white">
                      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-orange-light" strokeWidth={2} />
                      <span className="text-sm font-medium sm:text-base">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
              <span className="rounded-full border border-orange/30 bg-white px-4 py-2 text-xs font-semibold text-orange-dark shadow-softLg">
                Hyrix — Your HR apprentice · always on
              </span>
            </div>

            <div className="border-t border-surface-border bg-surface-muted px-8 py-4 text-center text-sm font-medium text-navy-600">
              Trains &amp; evolves to your requirements
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
