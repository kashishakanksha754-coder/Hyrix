import { Clock, Users, Star } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Reveal } from "@/components/ui/Reveal";

export function Hero() {
  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-white pb-20 pt-16 sm:pb-28 sm:pt-24"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-dot-grid bg-dot-sm opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]"
        aria-hidden
      />

      <div className="container-hyrix relative flex flex-col items-center text-center">
        <Reveal>
          <span className="section-eyebrow">AI-powered recruitment</span>
        </Reveal>

        <Reveal delay={0.08}>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
            Hire Smarter. Hire Faster.{" "}
            <span className="text-orange">Hire Better</span> with Hyrix.
          </h1>
        </Reveal>

        <Reveal delay={0.16}>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-navy-600 sm:text-lg">
            Empower your HR team with AI-powered recruitment. Automate
            repetitive hiring tasks so your existing HR team can focus on
            strategic decisions. Hyrix streamlines the entire recruitment
            lifecycle — from sourcing to offer management — cutting hiring
            time and improving candidate quality.
          </p>
        </Reveal>

        <Reveal delay={0.24}>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href="#contact" className="btn-primary px-7 py-3.5 text-base">
              Request a demo
            </a>
            <a
              href="#how-it-works"
              className="btn-secondary px-7 py-3.5 text-base"
            >
              See how it works
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.32} className="mt-16 w-full">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <StatCard
              icon={Clock}
              value="10x"
              label="Faster Hiring"
              description="Reduce time-to-hire by up to 80%"
            />
            <StatCard
              icon={Users}
              value="90%"
              label="Less Manual Work"
              description="Automate repetitive recruitment tasks"
            />
            <StatCard
              icon={Star}
              value="2x"
              label="Better Quality Hires"
              description="AI-driven screening for the best match"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
