import { SectionHeading } from "@/components/ui/SectionHeading";
import { NumberedCard } from "@/components/ui/NumberedCard";
import { Reveal } from "@/components/ui/Reveal";

const CARDS = [
  {
    number: "01",
    title: "Hiring becomes a treadmill",
    description:
      "HR is buried by constant churn. High attrition means good people keep leaving — and every exit forces the team to start the hunt for a quality replacement all over again. The search never really stops.",
  },
  {
    number: "02",
    title: "AI in 2026 — adaptive by design",
    description:
      "AI has grown up — and adapts to you. AI in 2026 is far more capable and keeps learning. It now customises itself to each organisation's needs, across every field — science, medicine, manufacturing, and back-office alike.",
  },
  {
    number: "03",
    title: "Always on. No time gap.",
    description:
      "Hyrix runs the whole search — 24/7. Hyrix screens the entire pipeline, automates every step and surfaces reliable, well-matched candidates — with no waiting, because it works around the clock, every day.",
  },
];

export function WhyNow() {
  return (
    <section className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading eyebrow="Why Now" title="The window is open. Right now." />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {CARDS.map((c, i) => (
            <Reveal key={c.number} delay={i * 0.08}>
              <NumberedCard {...c} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3}>
          <p className="mx-auto mt-12 max-w-3xl text-center text-lg font-semibold text-navy-900">
            The burden on HR is at its peak, AI has finally matured to carry
            it, and Hyrix puts that to work for your team — screening,
            automating and sourcing quality candidates around the clock.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
