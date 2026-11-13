"use client";

import Header from "./components/commons/Header";
import { WIDE_BLOCK_CLASS } from "./components/landing/wide-block";
import PricingComparison from "./pricing/PricingComparison";
import { useLanguage } from "./components/providers/language-context";
import {
  HeroDots,
  HowItWorks,
  StartCreatingLink,
  WalkthroughVideo,
} from "./components/landing";

export default function Home(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="min-h-dvh overflow-x-clip bg-white text-[#171717] font-sans antialiased">
      <Header />
      <main className="mx-auto w-[calc(100%-48px)] max-w-[1040px]">
        <section
          id="hero"
          className={`relative mb-4 flex flex-col items-center gap-10 overflow-hidden rounded-3xl px-6 py-24 md:mb-5 md:py-32 ${WIDE_BLOCK_CLASS}`}
        >
          <HeroDots className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_42%_38%_at_50%_50%,transparent_55%,black_100%)]" />
          <div className="relative flex w-full flex-col items-center gap-10">
            <div className="flex max-w-[860px] flex-col items-center gap-6 text-center">
              <h1 className="m-0 text-[clamp(2.25rem,5.6vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.045em] font-[family-name:var(--font-geist)]">
                {t("Stop guessing which ads will work")}
              </h1>
              <p className="m-0 max-w-[680px] text-[18px] font-medium leading-[1.45] tracking-[-0.02em] text-zinc-500 md:text-[21px]">
                {t(
                  "Narrativee keeps watching your competitors ads and metrics, spots the ones that stay live because they pay, and makes your version of them, each with the reason it should work and learns from your past performances",
                )}
              </p>
            </div>
            <div id="start" className="w-full max-w-[540px]">
              <StartCreatingLink
                location="hero"
                websiteInput
                className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
              >
                {t("Amplify my brand →")}
              </StartCreatingLink>
            </div>
          </div>
        </section>
        <HowItWorks />
        <PricingComparison className={WIDE_BLOCK_CLASS} isLarge />
        <WalkthroughVideo />
      </main>
    </div>
  );
}
