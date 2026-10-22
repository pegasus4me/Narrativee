"use client";

import Image from "next/image";
import Link from "next/link";
import landingWorkspace from "public/landing-workspace.png";
import Header from "./components/commons/Header";
import StartCreatingLink from "./components/landing/StartCreatingLink";
import VisitorStats from "./components/landing/VisitorStats";
import { useLanguage } from "./components/providers/language-context";
import {
  socialPlatformBackgrounds,
  socialPlatformLogos,
} from "@/lib/social-platform-logos";

const steps = [
  {
    title: "Never re-explain your brand",
    copy: "Brand Brain keeps your products, rules, audience and confirmed preferences, so every campaign starts from what makes your brand yours.",
  },
  {
    title: "Brief once",
    copy: "Choose the objective, market, dates and offer. Each creative file inherits them for the product you want to advertise.",
  },
  {
    title: "Know what to say before you design",
    copy: "Your strategist studies competitor ads and your product, then proposes creative angles. You keep the ones worth pursuing.",
  },
  {
    title: "Ads ready to launch",
    copy: "Your creative agent turns each approved angle into ads built on your brand. Refine them in Studio and keep the ones you will run.",
  },
];

const questions = [
  {
    question: "What is Narrativee?",
    answer:
      "Narrativee is a creative strategist for small businesses that run ads. Two agents work with you: one studies your market and proposes angles, the other turns the angles you approve into ad creatives built on your brand.",
  },
  {
    question: "How is it different from an image generator?",
    answer:
      "A generator turns a product photo into an image. Narrativee decides what the ad should say first, using your Brand Brain and the ads your competitors run, and you approve the angles before any creative is made.",
  },
  {
    question: "Does it learn from my ad results?",
    answer:
      "That is where Narrativee is heading. You can already connect your Meta ad account in read-only mode. Bringing each creative's results back into Narrativee, and learning from them for the next campaign, is still in development.",
  },
  {
    question: "Can I try it today?",
    answer:
      "Create an account to try the beta. Scan your website, review your Brand Brain, create a campaign, then review the angles your strategist proposes before your creatives are made. Meta ads come first; other platforms will follow.",
  },
];

export default function Home(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="relative min-h-screen overflow-x-clip bg-white text-[#171717] [color-scheme:light] font-sans antialiased">
      <Header />
      <main
        id="top"
        className="relative mx-auto w-[calc(100%-48px)] md:w-[min(60%,1120px)]"
      >
        <section
          className="relative left-1/2 flex w-[min(calc(100vw-48px),1120px)] -translate-x-1/2 justify-center py-12 text-center md:py-20"
          aria-labelledby="hero-title"
        >
          <div className="w-full min-w-0 max-w-[960px]">
            <div className="max-w-full">
              <h1
                id="hero-title"
                className="m-0 text-[calc(clamp(2.5rem,5.5vw,4.5rem)+1px)] font-medium leading-[1.2] tracking-[-0.045em]"
              >
                {t("Stop guessing what your ads should say.")}
              </h1>
              <p className="mx-auto mt-6 max-w-[620px] text-[19px] md:text-[23px] font-semibold tracking-[-0.025em] text-[#525252]">
                {t(
                  "Get ready-to-launch ads for your next campaign, each built on an angle your market already responds to. No agency, no blank page.",
                )}
              </p>
              <div
                id="start"
                className="mx-auto mt-8 w-full max-w-xl scroll-mt-28"
              >
                <StartCreatingLink
                  location="hero"
                  websiteInput
                  className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
                >
                  {t("Start my first campaign →")}
                </StartCreatingLink>
              </div>
              <ul
                aria-label="Social platforms"
                className="mx-auto mt-8 flex max-w-full flex-wrap items-center justify-center gap-4 p-0 list-none sm:gap-6"
              >
                {Object.entries(socialPlatformLogos).map(([platform, src]) => (
                  <li
                    key={platform}
                    style={{
                      filter:
                        platform === "tiktok"
                          ? "drop-shadow(-1px -1px 0 #25f4ee) drop-shadow(1px 1px 0 #fe2c55)"
                          : undefined,
                    }}
                  >
                    <span
                      role="img"
                      aria-label={platform === "x" ? "X" : platform}
                      className="block size-5 sm:size-6"
                      style={{
                        background: socialPlatformBackgrounds[platform],
                        mask: `url(${src}) center / contain no-repeat`,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          className="relative left-1/2 mb-[110px] w-[min(calc(100vw-48px),1120px)] -translate-x-1/2 overflow-hidden rounded-xl md:mb-[155px]"
          aria-label={t("Narrativee creative workspace")}
        >
          <Image
            src={landingWorkspace}
            alt="Narrativee Studio showing AI agents and two skincare campaign creatives"
            sizes="(max-width: 1168px) calc(100vw - 48px), 1120px"
            className="block h-auto w-full"
          />
        </section>

        <section
          id="features"
          className="relative left-1/2 mb-[110px] w-screen -translate-x-1/2 scroll-mt-24 bg-[#111111] py-20 text-white md:mb-[155px] md:py-28"
        >
          <div className="mx-auto grid w-[calc(100%-48px)] grid-cols-1 gap-7 md:w-[min(60%,1120px)] md:grid-cols-2 md:gap-6">
            <div className="max-w-[420px]">
              <h2 className="m-0 text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-white md:text-[calc(2.75rem+1px)]">
                {t("Your next campaign, without the blank page")}
              </h2>
            </div>
            <ol className="m-0 max-w-[720px] list-none p-0">
              {steps.map((step, index) => (
                <li
                  className="pb-[21px] md:pb-[27px] mb-[25px] md:mb-[34px] last:mb-0 border-b border-[#333333]"
                  key={step.title}
                >
                  <div className="mb-[5px] text-[21px] md:text-[23px] font-[550] text-[#f3f3f3]">
                    <span className="mr-3 text-[#737373]">{index + 1}</span>
                    {t(step.title)}
                  </div>
                  <p className="m-0 max-w-[610px] text-[18px] md:text-[20px] font-medium leading-[1.5] text-[#a3a3a3]">
                    {t(step.copy)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="solution"
          className="mb-[110px] md:mb-[155px] scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-6"
        >
          <div className="max-w-[420px]">
            <h2 className="m-0 text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]">
              {t("Ads with a reason to work")}
            </h2>
          </div>
          <div className="md:col-start-2 max-w-[690px]">
            <p className="m-0 text-[20px] md:text-[23px] font-medium tracking-[-0.02em] leading-[1.5] text-[#595959]">
              {t(
                "Any assistant can turn a product photo into an ad. Narrativee decides what the ad should say first, from what your market already responds to and what your brand stands for, so every creative carries a clear angle instead of a guess.",
              )}
            </p>
          </div>
        </section>

        <section className="mb-[110px] md:mb-[155px] scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-6">
          <div className="max-w-[420px]">
            <h2 className="m-0 text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]">
              {t("Better ads with every campaign")}
            </h2>
          </div>
          <div className="md:col-start-2 max-w-[690px]">
            <div className="mb-4 text-sm uppercase tracking-[0.08em] text-[#666666]">
              {t("In development")}
            </div>
            <p className="m-0 text-[20px] md:text-[23px] font-medium tracking-[-0.02em] leading-[1.5] text-[#595959]">
              {t(
                "Connect your Meta ad account. Once your creatives are live, their results will come back to Narrativee, so the next angles start from what worked for your brand.",
              )}
            </p>
          </div>
        </section>

        <section
          id="get-started"
          className="mb-[110px] md:mb-[155px] scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-6"
        >
          <h2 className="m-0 max-w-[420px] text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]">
            {t("Agency-level creative, without the agency")}
          </h2>
          <div className="md:col-start-2 max-w-[700px]">
            <p className="m-0 mb-[26px] text-[20px] md:text-[22px] leading-[1.5] text-[#595959]">
              {t(
                "Bring your website and your next campaign. Your strategist and creative agents work with you in one workspace, and you stay the creative director.",
              )}
            </p>
            <StartCreatingLink
              location="footer"
              websiteInput
              className="inline-flex items-center rounded-full px-6 py-3 text-base font-semibold text-white"
            >
              {t("Start my first campaign →")}
            </StartCreatingLink>
          </div>
        </section>

        <section
          className="mb-[110px] md:mb-[155px] scroll-mt-12 grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-6"
          aria-labelledby="faq-title"
        >
          <h2
            id="faq-title"
            className="m-0 max-w-[420px] text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]"
          >
            {t("Frequently asked")}
          </h2>
          <div className="md:col-start-2">
            {questions.map((item, index) => (
              <details
                className="group border-b border-[#e5e5e5]"
                key={item.question}
                open={index === 0}
              >
                <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 py-[21px] text-left text-[18px] md:text-[20px] text-[#171717] [&::-webkit-details-marker]:hidden after:content-['+'] after:text-[#595959] after:text-[25px] after:transition-transform after:duration-180 group-open:after:rotate-45">
                  {t(item.question)}
                </summary>
                <div className="max-w-[680px] pr-[35px] pb-[22px] text-[18px] leading-[1.55] text-[#595959]">
                  {t(item.answer)}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-10 pt-10 pb-6 md:pt-14">
        <div className="mx-auto w-[calc(100%-48px)] max-w-[1440px]">
          <Link
            className="mt-12 block transition-opacity hover:opacity-80 md:mt-16"
            href="#top"
            aria-label="Narrativee — back to top"
          >
            <Image
              src="/logo-dark.png"
              alt="Narrativee"
              width={2511}
              height={480}
              sizes="(max-width: 768px) calc(100vw - 48px), min(100vw - 48px, 1440px) "
              className="block h-auto w-full opacity-10"
            />
          </Link>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[#e5e5e5] pt-5 text-sm text-[#747474] md:mt-14">
            <span>© {new Date().getFullYear()} Narrativee</span>
            <Link
              className="transition-colors hover:text-[#171717]"
              href="/pricing"
            >
              {t("Pricing")}
            </Link>
            <a
              className="transition-colors hover:text-[#171717]"
              href="mailto:contact@narrativee.com"
            >
              contact@narrativee.com
            </a>
            <span>{t("Designed to keep creating.")}</span>
            <VisitorStats />
          </div>
        </div>
      </footer>
    </div>
  );
}
