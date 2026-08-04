import { SectionHeading } from "@/components/ui/SectionHeading";
import { ComparisonTable } from "@/components/ui/ComparisonTable";
import { Reveal } from "@/components/ui/Reveal";

export function Comparison() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading eyebrow="Comparison" title="No one else does all of this." />

        <Reveal delay={0.15} className="mt-12">
          <ComparisonTable />
        </Reveal>

        <Reveal delay={0.22}>
          <p className="mx-auto mt-10 max-w-3xl text-center text-lg font-semibold text-navy-900">
            AI voice interviews + a full ATS + a human gate at every stage +
            integrated transcripts + one-post multi-portal reach — that
            combination exists nowhere else.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
