import { UserCheck, FileClock, Eye, Globe2, Scale } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { Reveal } from "@/components/ui/Reveal";

const CARDS = [
  {
    icon: UserCheck,
    title: "A human always decides",
    description:
      "A recruiter approves every stage — Hyrix never makes an autonomous hiring call. Aligned with the EU AI Act's rules for high-risk hiring AI (in force August 2026).",
  },
  {
    icon: FileClock,
    title: "A complete audit trail",
    description:
      "Full transcripts and rubric-matched scores for every candidate — ready for bias audits like NYC Local Law 144.",
  },
  {
    icon: Eye,
    title: "Explainable scoring",
    description:
      "Every score traces back to the criteria you set and the candidate's own words — no black box.",
  },
  {
    icon: Globe2,
    title: "Your data, your region",
    description:
      "Consent capture, candidate notice, and configurable data residency — GDPR and India DPDP ready.",
  },
  {
    icon: Scale,
    title: "Fair by design",
    description:
      "Scoring on evidence and skills, with monitoring built in to keep outcomes equitable across groups.",
  },
];

export function SafeToDeploy() {
  return (
    <section className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="Safe to Deploy"
          title="Built for trust, not just speed."
          subtitle="AI in hiring is now regulated. Hyrix is designed so you stay compliant by default."
        />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.05}>
              <FeatureCard icon={c.icon} title={c.title} description={c.description} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3}>
          <p className="mx-auto mt-12 max-w-3xl text-center text-lg font-semibold text-navy-900">
            Deploy without fear — the controls regulators now require are the
            way Hyrix already works — not a bolt-on.
          </p>
        </Reveal>

        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-navy-400">
          References: EU AI Act (Annex III, high-risk hiring, effective 2
          August 2026); NYC Local Law 144; GDPR; India DPDP Act.
        </p>
      </div>
    </section>
  );
}
