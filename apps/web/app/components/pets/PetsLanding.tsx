"use client";

import Header from "../commons/Header";
import { HowItWorks, LandingFooter } from "../landing";
import PetsHero from "./PetsHero";
import PetsOffer from "./PetsOffer";
import PetsPilot from "./PetsPilot";
import PetsProblem from "./PetsProblem";

/** The landing for pet brands: problem first, then the offer and the pilot. */
export default function PetsLanding(): React.ReactNode {
  return (
    <div className="min-h-dvh overflow-x-clip bg-white text-[#171717] [color-scheme:light] font-sans antialiased">
      <Header />
      <PetsHero />
      <main className="mx-auto w-[calc(100%-48px)] max-w-[1040px]">
        <PetsProblem />
        <PetsOffer />
        <HowItWorks />
        <PetsPilot />
      </main>
      <LandingFooter />
    </div>
  );
}
