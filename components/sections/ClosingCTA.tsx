import { Mail, Globe, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/ui/Reveal";

const OFFICES = [
  {
    title: "UAE Office",
    address: "Office No. 59/5, Hamsah Building, Al Karama, Dubai, UAE",
  },
  {
    title: "India Office",
    address:
      "Unit 405–406, 4th Floor, Tower B, Bhutani Techno Park, Sector-127, Noida",
  },
];

export function ClosingCTA() {
  return (
    <section id="contact" className="relative overflow-hidden bg-navy-900 py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-0 bg-dot-grid-dark bg-dot-sm opacity-70 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]"
        aria-hidden
      />

      <div className="container-hyrix relative flex flex-col items-center text-center">
        <Reveal>
          <Logo variant="light" iconClassName="h-14 w-14" showWordmark={false} />
        </Reveal>

        <Reveal delay={0.08}>
          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.14em] text-orange-light">
            Thank you.
          </p>
        </Reveal>

        <Reveal delay={0.14}>
          <h2 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            See Hyrix hire for you — live.
          </h2>
        </Reveal>

        <Reveal delay={0.2}>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
            Give Hyrix one open role. Watch it post everywhere, screen every
            applicant, and interview the best — implement Hyrix today.
          </p>
        </Reveal>

        <Reveal delay={0.26}>
          <a href="mailto:info@hyrixai.com" className="btn-primary mt-9 px-8 py-3.5 text-base">
            Request a demo
          </a>
        </Reveal>

        <Reveal delay={0.32}>
          <div className="mt-8 flex flex-col items-center gap-2 text-sm text-white/60 sm:flex-row sm:gap-6">
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4 text-orange-light" />
              info@hyrixai.com
            </span>
            <span className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-orange-light" />
              www.hyrixai.com
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.38} className="mt-16 w-full">
          <div className="mx-auto grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-2">
            {OFFICES.map((o) => (
              <div
                key={o.title}
                className="rounded-card border border-white/10 bg-white/5 p-6 text-left"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <MapPin className="h-4 w-4 text-orange-light" />
                  {o.title}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{o.address}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
