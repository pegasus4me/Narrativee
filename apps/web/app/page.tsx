"use client";

import Header from "./components/commons/Header";
import {
  HeroBackdrop,
  HowItWorks,
  LandingFooter,
  StartCreatingLink,
  WalkthroughVideo,
} from "./components/landing";
import { useLanguage } from "./components/providers/language-context";

export default function Home(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="min-h-dvh overflow-x-clip bg-white text-[#171717] font-sans antialiased">
      <Header darkOverSectionId="hero" />
      {/* Only the hero is dark; it is pulled up by the header's height so it starts under the transparent header. */}
      <div
        id="hero"
        className="dark relative -mt-[76px] bg-[#0a0a0b] text-white [color-scheme:dark]"
      >
        {/* A faint grid behind the headline, masked so it fades out before the edges and the next section. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_75%_at_50%_35%,black,transparent)]"
        />
        <HeroBackdrop />
        <section
          id="top"
          className="relative mx-auto flex w-[calc(100%-48px)] max-w-[1200px] flex-col items-center pb-16 pt-[140px] text-center md:pb-24 md:pt-[172px]"
          aria-labelledby="hero-title"
        >
          <h1
            id="hero-title"
            className="m-0 max-w-[860px] text-[clamp(2.75rem,5.6vw,5rem)] font-semibold leading-[1.05] tracking-[-0.045em]"
          >
            {t("Stop guessing which ads will work")}
          </h1>
          <p className="mt-6 max-w-[680px] text-[18px] font-medium leading-[1.45] tracking-[-0.02em] text-zinc-400 md:text-[21px]">
            {t(
              "Your market is saturated and most ad tests lose money. Narrativee finds the ads your competitors keep running because they pay, shows you why they work, and builds the strategy for your version around your brand and voice.",
            )}
          </p>
          <div id="start" className="mt-8 w-full max-w-[540px]">
            <StartCreatingLink
              location="hero"
              websiteInput
              className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
            >
              {t("Amplify my brand →")}
            </StartCreatingLink>
          </div>
        </section>
      </div>
      {/* The ad strip is off until we have example ads from non-pet brands; add <AdWall /> back here then. */}
      <main className="mx-auto w-[calc(100%-48px)] max-w-[1040px]">
        <WalkthroughVideo />
        <HowItWorks />
      </main>
      <LandingFooter />
    </div>
  );
}
