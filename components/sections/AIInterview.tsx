import { Mic, GitBranch, Target } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CandidateScoreCard } from "@/components/ui/CandidateScoreCard";
import { Reveal } from "@/components/ui/Reveal";

const BULLETS = [
  {
    icon: Mic,
    title: "A real voice conversation",
    description:
      "Hyrix calls the candidate and talks — no chatbot forms, no scheduling ping-pong.",
  },
  {
    icon: GitBranch,
    title: "Adaptive follow-ups",
    description:
      "It probes deeper when an answer is strong or vague — just like a good recruiter would.",
  },
  {
    icon: Target,
    title: "Scored live against your rubric",
    description:
      "Every answer is matched to the criteria you set, with the evidence attached.",
  },
];

export function AIInterview() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          align="left"
          eyebrow="The AI Interview"
          title="Hyrix interviews — so your team doesn't have to."
        />

        <div className="mt-12 grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            {BULLETS.map((b, i) => (
              <Reveal key={b.title} delay={i * 0.08}>
                <div className="flex gap-4">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-btn bg-orange/10 text-orange-dark">
                    <b.icon className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-navy-900">{b.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-navy-500">
                      {b.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <CandidateScoreCard />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
