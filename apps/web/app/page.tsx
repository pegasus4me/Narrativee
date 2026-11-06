"use client";

import Image from "next/image";
import Header from "./components/commons/Header";
import {
  AdWall,
  HowItWorks,
  LandingFooter,
  SourceProof,
  StartCreatingLink,
  WalkthroughVideo,
} from "./components/landing";
import { useLanguage } from "./components/providers/language-context";

export default function Home(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="dark min-h-dvh overflow-x-clip bg-[#0a0a0b] text-white [color-scheme:dark] font-sans antialiased">
      <Header />
      {/* Pulled up by the header's height so the photo starts under the transparent header. */}
      <div className="relative -mt-[76px]">
        <Image
          src="/landing/hero-cat-shelf.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_20%]"
        />
        {/* Darkens the photo for the white text, then fades into the page black so there is no hard edge. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/25 to-[#0a0a0b]"
        />
        <section
          id="top"
          className="relative mx-auto flex w-[calc(100%-48px)] max-w-[1200px] flex-col items-start pb-16 pt-[124px] text-left md:pb-24 md:pt-[140px]"
          aria-labelledby="hero-title"
        >
          {/* Kept to the left half so the cat on the right of the photo stays visible. */}
          <h1
            id="hero-title"
            className="m-0 max-w-[min(600px,100%)] text-[clamp(2.75rem,4.8vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.045em] md:max-w-[min(600px,50vw)]"
          >
            {t("Create memorable ads for your pet brand")}
          </h1>
          <p className="mt-6 max-w-[540px] text-[19px] font-semibold tracking-[-0.025em] text-[#525252] dark:text-zinc-400 md:text-[23px]">
            {t(
              "On-brand ads built from the pet ads already winning in your category. No briefs, no chasing, no rounds of changes.",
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
      <AdWall />
      <main className="mx-auto w-[calc(100%-48px)] max-w-[1040px]">
        <WalkthroughVideo />
        <HowItWorks />
        <SourceProof />
      </main>
      <LandingFooter />
    </div>
  );
}
