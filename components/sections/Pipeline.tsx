import { SectionHeading } from "@/components/ui/SectionHeading";
import { PipelineStep } from "@/components/ui/PipelineStep";
import { Reveal } from "@/components/ui/Reveal";

const STEPS = [
  {
    label: "Post on multiple channels",
    title: "Job Posting",
    description:
      "Create a job in seconds and post it across multiple job boards, your career page, and social channels.",
  },
  {
    label: "Shortlisting the CVs",
    title: "Resume Parsed",
    description:
      "Resumes are automatically parsed and shortlisted, with skills, experience, and education extracted into structured profiles.",
  },
  {
    label: "Prescreening asked by HR",
    title: "AI Screening Call",
    description:
      "Hyrix places a prescreening call to ask standard HR questions and confirm candidate details before moving them forward.",
  },
  {
    label: "Skills & fit evaluation",
    title: "AI Assessment",
    description:
      "Automatically assess skills, aptitude, and role fit with custom tests and real-world evaluations.",
  },
  {
    label: "AI interviews that understand",
    title: "AI Interview",
    description:
      "Conduct structured voice/video interviews with adaptive follow-up questions and intelligent insights.",
  },
  {
    label: "Smart offer management",
    title: "Generating Offer",
    description:
      "Generate personalised offer letters, manage approvals, and send offers — faster and error-free.",
  },
];

export function Pipeline() {
  return (
    <section id="how-it-works" className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="Meet Hyrix"
          title="One AI recruiter. The whole funnel."
        />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.06}>
              <PipelineStep step={i + 1} {...s} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.35}>
          <p className="mx-auto mt-12 max-w-3xl text-center text-lg font-semibold text-navy-900">
            Hyrix automates every step — posting, parsing, prescreening,
            assessing, interviewing and generating offers — and pauses for
            your approval at each gate. You stay in control; the busywork
            disappears.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
