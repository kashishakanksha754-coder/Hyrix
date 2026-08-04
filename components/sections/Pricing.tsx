import { SectionHeading } from "@/components/ui/SectionHeading";
import { PricingCard } from "@/components/ui/PricingCard";
import { Reveal } from "@/components/ui/Reveal";

const PLANS = [
  {
    name: "Free Trial",
    price: "$0",
    cadence: "/ 30 days",
    tagline: "Try before you commit",
    cta: "Get started",
    features: [
      "100 voice minutes included",
      "25 resume screens/mo",
      "2 active job roles",
      "Unlimited resume & MCQ scoring",
    ],
  },
  {
    name: "Pilot",
    price: "$199",
    cadence: "/mo",
    tagline: "Small teams getting started",
    cta: "Get started",
    features: [
      "400 voice minutes/mo",
      "200 resume screens/mo",
      "5 active job roles",
      "AI offer-letter generation",
    ],
  },
  {
    name: "Growth",
    price: "$599",
    cadence: "/mo",
    tagline: "Growing recruiting teams",
    cta: "Get started",
    highlighted: true,
    features: [
      "1,500 voice minutes/mo",
      "1,000 resume screens/mo",
      "25 active job roles",
      "Talent pools & audit log",
    ],
  },
  {
    name: "Scale",
    price: "$1,499",
    cadence: "/mo",
    tagline: "High-volume & enterprise",
    cta: "Talk to sales",
    features: [
      "4,000 voice minutes/mo",
      "Unlimited resume screens",
      "Unlimited roles & seats",
      "API access & white-label",
    ],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="bg-white py-20 sm:py-28">
      <div className="container-hyrix">
        <SectionHeading
          eyebrow="Pricing"
          title="Start free. Scale as you grow."
        />

        <Reveal delay={0.1}>
          <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-navy-500">
            All plans include unlimited resume scoring, MCQ assessments,
            multi-portal distribution, and human review.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.07}>
              <PricingCard {...p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
