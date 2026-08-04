import {
  Target,
  Mic,
  Globe,
  MessageSquareText,
  FileCheck2,
  ShieldCheck,
  Users,
  Workflow,
} from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { Reveal } from "@/components/ui/Reveal";

const CAPABILITIES = [
  {
    icon: Target,
    title: "Fit-based screening",
    description: "Every CV scored on real requirements, not keyword matching.",
  },
  {
    icon: Mic,
    title: "Voice AI interviews",
    description: "Adaptive voice calls with genuine, in-depth follow-up questions.",
  },
  {
    icon: Globe,
    title: "20+ job portals",
    description: "One post reaches Naukri, LinkedIn, Bayt, Indeed and more by region.",
  },
  {
    icon: MessageSquareText,
    title: "Plain-language setup",
    description: "Describe the role in words — Hyrix configures the entire funnel.",
  },
  {
    icon: FileCheck2,
    title: "Scores + transcripts",
    description: "A rubric-matched evidence pack for every candidate you review.",
  },
  {
    icon: ShieldCheck,
    title: "Human approval gates",
    description: "Nothing advances without your sign-off. You stay in control.",
  },
  {
    icon: Users,
    title: "Talent pools",
    description: "Great candidates you passed on are kept warm for the next role.",
  },
  {
    icon: Workflow,
    title: "End-to-end automation",
    description: "Posting to offer letter runs on autopilot while you focus on people.",
  },
];

export function Capabilities() {
  return (
    <section id="capabilities" className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading eyebrow="Capabilities" title="Everything Hyrix does." />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.04}>
              <FeatureCard icon={c.icon} title={c.title} description={c.description} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
