import { useLanguage } from "../providers/language-context";
import AngleProposalsDemo from "./AngleProposalsDemo";
import MediaSlot from "./MediaSlot";
import ResearchActivityDemo from "./ResearchActivityDemo";
import SectionHeading from "./SectionHeading";
import { WORKFLOW_STEPS } from "./landing-content";
import { Sticker } from "./stickers/Sticker";
import { brand } from "./stickers/fun";

const SCREENSHOT_SIZES = "(min-width: 768px) 50vw, 100vw";
const STICKER_PALETTE = brand("#ff78e4", "#cc48b5");

/** The five stages of the ad workflow, one container each: the text on one side, its screenshot or live demo on the other. */
export default function HowItWorks(): React.ReactNode {
  const { t } = useLanguage();

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-24 py-20 md:py-28"
    >
      <SectionHeading
        id="how-it-works-title"
        eyebrow="How it works"
        title="Your pet brand's ad workflow, run by AI agents"
        subtitle="From the first competitor ad to the last ROAS number, in one place."
      />
      <ol className="m-0 mt-14 flex list-none flex-col gap-6 p-0 md:mt-20 md:gap-8">
        {WORKFLOW_STEPS.map((step) => (
          <li
            key={step.title}
            className="grid items-center gap-8 rounded-3xl bg-[#f7f7f7] p-6 dark:bg-white/[0.04] md:grid-cols-2 md:gap-12 md:p-10"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <h3 className="m-0 text-[40px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[60px]">
                  {t(step.title)}
                </h3>
                <div
                  aria-hidden="true"
                  className="-mt-8 w-24 shrink-0 md:-mt-12 md:w-40"
                >
                  <Sticker icon={step.sticker} palette={STICKER_PALETTE} />
                </div>
              </div>
              <p className="m-0 mt-5 max-w-[520px] text-[19px] leading-[1.5] text-[#525252] dark:text-zinc-400 md:text-[22px]">
                {t(step.copy)}
              </p>
            </div>
            {step.visual.kind === "research-activity" ? (
              <ResearchActivityDemo />
            ) : step.visual.kind === "angle-proposals" ? (
              <AngleProposalsDemo />
            ) : (
              <MediaSlot
                slot={step.visual.slot}
                sizes={SCREENSHOT_SIZES}
                className="aspect-[16/10] w-full"
              />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
