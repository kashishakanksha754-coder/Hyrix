import { ArrowDown } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";

type Node =
  | { type: "step"; label: string }
  | { type: "decision"; label: string; branches: string[] }
  | { type: "end"; label: string };

const FLOW: Node[] = [
  { type: "step", label: "Recruiter posts the job" },
  { type: "step", label: "140 apply" },
  { type: "step", label: "Resume parsed (60 parsed)" },
  { type: "step", label: "AI screening call" },
  {
    type: "decision",
    label: "Pass?",
    branches: ["Fail → rejected, score + transcript saved"],
  },
  { type: "step", label: "Skills assessment" },
  { type: "decision", label: "Passes?", branches: ["Score + transcript saved"] },
  { type: "step", label: "Hyrix AI interview" },
  {
    type: "decision",
    label: "Select? / Pass?",
    branches: [
      "Not selected → talent pool",
      "Fail → rejected",
      "No-show/fail → rejected",
    ],
  },
  { type: "step", label: "Recruiter reviews shortlist" },
  { type: "step", label: "Hyrix drafts offer" },
  { type: "step", label: "Offer sent" },
  { type: "decision", label: "Accepts?", branches: ["Declines → next candidate"] },
  { type: "end", label: "HIRED" },
];

export function EndToEnd() {
  return (
    <section className="bg-surface-muted py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="End to End"
          title="Hyrix runs it. You approve."
        />

        <Reveal delay={0.15}>
          <div className="mx-auto mt-12 flex max-w-xl flex-col items-center">
            {FLOW.map((node, i) => (
              <div key={i} className="flex w-full flex-col items-center">
                {node.type === "step" && (
                  <div className="w-full rounded-btn border border-surface-border bg-white px-5 py-3.5 text-center text-sm font-medium text-navy-800 shadow-soft">
                    {node.label}
                  </div>
                )}

                {node.type === "decision" && (
                  <div className="flex w-full flex-col items-center gap-2">
                    <div className="w-full rounded-btn border-2 border-orange/50 bg-orange/10 px-5 py-3.5 text-center text-sm font-semibold text-orange-dark">
                      {node.label}
                    </div>
                    <div className="flex w-full flex-col gap-1.5 rounded-btn bg-navy-900/[0.03] px-4 py-3">
                      {node.branches.map((b) => (
                        <p key={b} className="text-center text-xs text-navy-500">
                          {b}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {node.type === "end" && (
                  <div className="w-full rounded-btn bg-navy-900 px-5 py-4 text-center text-base font-bold tracking-wide text-white">
                    {node.label}
                  </div>
                )}

                {i < FLOW.length - 1 && (
                  <ArrowDown className="my-2 h-4 w-4 shrink-0 text-navy-300" strokeWidth={2} />
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
