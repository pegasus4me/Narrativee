"use client";

import Image from "next/image";
import Link from "next/link";
import Header from "./components/commons/Header";
import FinalCallToAction from "./components/landing/FinalCallToAction";
import PromiseContrast from "./components/landing/PromiseContrast";
import ResultsLoop from "./components/landing/ResultsLoop";
import StartCreatingLink from "./components/landing/StartCreatingLink";
import VisitorStats from "./components/landing/VisitorStats";
import { WorkflowDemo } from "./components/landing/workflow-demo";
import { useLanguage } from "./components/providers/language-context";
import {
  socialPlatformBackgrounds,
  socialPlatformLogos,
} from "@/lib/social-platform-logos";

const steps = [
  {
    title: "Drop your website",
    copy: "Narrativee reads your site and builds your Brand Brain: products, colors, fonts and tone.",
  },
  {
    title: "Say what the campaign is for",
    copy: "Pick an objective and a product. That is the whole brief.",
  },
  {
    title: "Study what wins in your market",
    isWide: true,
    copy: "Competitor ads from the Meta Ad Library, ranked by reach, run time and variants, become 3 to 5 proposed angles.",
  },
  {
    title: "Keep the angles worth running",
    copy: "Select or reject each angle. Your choices shape the next run.",
  },
  {
    title: "Get ads ready to launch",
    isWide: true,
    copy: "Ads in your brand, in every Meta format, with their ad copy.",
  },
];

const questions = [
  {
    question: "What is Narrativee?",
    answer:
      "Narrativee turns your website into Meta ads built on what already works in your market. A research team studies your competitors' ads and proposes angles; a creative team turns the ones you pick into ads and their copy.",
  },
  {
    question: "How is it different from an image generator?",
    answer:
      "A generator turns a prompt into an image. Narrativee first finds the competitor ads that reach the most people and run the longest in your market, proposes angles from them, and only builds ads on the angles you approve.",
  },
  {
    question: "Does it track my ad results?",
    answer:
      "Yes. Connect your Meta ad account in read-only mode and Narrativee shows the results of each creative it made, so you know which angles to keep.",
  },
  {
    question: "Can I try it today?",
    answer:
      "Create an account to try the beta: enter your website, create a campaign, pick the angles you like and get your first ads. Meta ads come first; other platforms will follow.",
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
          aria-label={t("From website to ads")}
        >
          <WorkflowDemo />
        </section>

        <section
          id="features"
          className="relative left-1/2 mb-[110px] w-screen -translate-x-1/2 scroll-mt-24 bg-[#111111] py-16 text-white md:mb-[155px] md:py-20"
        >
          <ol className="mx-auto m-0 grid w-[calc(100%-48px)] list-none grid-cols-1 gap-x-14 gap-y-9 p-0 md:w-[min(80%,1120px)] md:grid-cols-3 md:gap-y-16">
            <li className="md:col-span-2">
              <h2 className="m-0 max-w-[560px] text-4xl font-medium leading-[1.1] tracking-[-0.035em] text-white md:text-[calc(3.25rem+1px)]">
                {t("Your website in. Ads ready to launch out.")}
              </h2>
            </li>
            {steps.map((step, index) => (
              <li
                key={step.title}
                className={step.isWide ? "md:col-span-2" : undefined}
              >
                <span
                  aria-hidden="true"
                  className="block text-[40px] font-medium leading-none tracking-[-0.05em] text-[#2e2e2e] md:text-[72px]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3
                  className={`m-0 mt-3 font-[550] tracking-[-0.025em] text-[#f3f3f3] ${
                    step.isWide
                      ? "text-[24px] md:text-[32px] leading-[1.15]"
                      : "text-[19px] md:text-[21px] leading-[1.25]"
                  }`}
                >
                  {t(step.title)}
                </h3>
                <p
                  className={`m-0 mt-2 font-medium leading-[1.45] text-[#8a8a8a] ${
                    step.isWide
                      ? "max-w-[520px] text-[17px] md:text-[19px]"
                      : "max-w-[300px] text-[16px]"
                  }`}
                >
                  {t(step.copy)}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <PromiseContrast />

        <ResultsLoop />

        <FinalCallToAction />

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
