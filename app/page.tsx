import { Hero } from "@/components/sections/Hero";
import { Problem } from "@/components/sections/Problem";
import { HRReality } from "@/components/sections/HRReality";
import { WhyNow } from "@/components/sections/WhyNow";
import { Apprentice } from "@/components/sections/Apprentice";
import { Pipeline } from "@/components/sections/Pipeline";
import { AIInterview } from "@/components/sections/AIInterview";
import { Capabilities } from "@/components/sections/Capabilities";
import { Product } from "@/components/sections/Product";
import { EndToEnd } from "@/components/sections/EndToEnd";
import { Comparison } from "@/components/sections/Comparison";
import { SafeToDeploy } from "@/components/sections/SafeToDeploy";
import { Pricing } from "@/components/sections/Pricing";
import { ClosingCTA } from "@/components/sections/ClosingCTA";

export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <HRReality />
      <WhyNow />
      <Apprentice />
      <Pipeline />
      <AIInterview />
      <Capabilities />
      <Product />
      <EndToEnd />
      <Comparison />
      <SafeToDeploy />
      <Pricing />
      <ClosingCTA />
    </>
  );
}
