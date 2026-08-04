import { Inbox, FileWarning, Hourglass, Share2, Flame, TrendingDown } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { Reveal } from "@/components/ui/Reveal";

const CARDS = [
  {
    icon: Inbox,
    title: "Application overload",
    description:
      "300+ applications per role now — roughly triple the 2021 level, as candidates mass-apply with AI.",
  },
  {
    icon: FileWarning,
    title: "The resume stopped being a signal",
    description:
      "Around 40% of candidates inflate their CVs with AI, so screening on paper no longer tells the truth.",
  },
  {
    icon: Hourglass,
    title: "The day disappears into screening",
    description:
      "6–8 hours per role spent sorting CVs — time recruiters would rather spend talking to people.",
  },
  {
    icon: Share2,
    title: "Tool & portal sprawl",
    description:
      "The same job is posted by hand to Naukri, LinkedIn, Indeed and more — so the same candidates end up duplicated across separate inboxes.",
  },
  {
    icon: Flame,
    title: "Recruiter burnout",
    description:
      "Nearly half of recruiters report burnout from repetitive admin work — the top cause of TA attrition.",
  },
  {
    icon: TrendingDown,
    title: "More reqs, smaller teams",
    description:
      "72% of employers can't find the talent they need — while teams are asked to hire faster with less.",
  },
];

export function HRReality() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="The HR Reality in 2026"
          title="Recruiters are drowning — not underperforming."
          subtitle="The bottleneck has moved from finding candidates to sorting them. The tools haven't kept up — the HR team absorbs the gap."
        />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.05}>
              <FeatureCard icon={c.icon} title={c.title} description={c.description} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3}>
          <p className="mt-12 text-center text-lg font-semibold text-navy-900">
            None of this is a people problem — it&apos;s a process problem.
            It&apos;s exactly the work Hyrix is built to take over.
          </p>
        </Reveal>

        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-navy-400">
          Sources: Ashby / HR Dive (300+ applications, 2026); Employ TA
          survey; Deloitte 2026 (resume inflation); ManpowerGroup 2026 Talent
          Shortage.
        </p>
      </div>
    </section>
  );
}
