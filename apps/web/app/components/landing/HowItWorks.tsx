import { useLanguage } from "../providers/language-context";
import StepVisualView from "./StepVisualView";
import SectionHeading from "./SectionHeading";
import { WORKFLOW_STEPS } from "./landing-content";
import { Sticker } from "./stickers/Sticker";
import { brand } from "./stickers/fun";

const STICKER_PALETTE = brand("#ff78e4", "#cc48b5");
// Bento layout on a 6-column grid: two wide cards, then three narrow ones. One entry per workflow step, in order.
const STEP_SPANS = [
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2",
] as const;

/** The five stages of the ad workflow, as a bento grid: each card has its text on top and its live demo below. */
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
      {/* Breaks out of the page column to the header's max width (1504px). */}
      <ol className="relative left-1/2 m-0 mt-14 grid w-[calc(100vw-48px)] max-w-[1504px] -translate-x-1/2 list-none grid-cols-1 gap-4 p-0 md:mt-20 md:grid-cols-6 md:gap-5">
        {WORKFLOW_STEPS.map((step, index) => (
          <li
            key={step.title}
            className={`flex flex-col gap-8 rounded-3xl bg-[#f7f7f7] p-6 dark:bg-white/[0.04] md:p-8 ${STEP_SPANS[index]}`}
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <h3 className="m-0 text-[34px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[38px]">
                  {t(step.title)}
                </h3>
                <div
                  aria-hidden="true"
                  className="-mt-6 w-20 shrink-0 md:-mt-8 md:w-28"
                >
                  <Sticker icon={step.sticker} palette={STICKER_PALETTE} />
                </div>
              </div>
              <p className="m-0 mt-4 text-[17px] leading-[1.5] text-[#525252] dark:text-zinc-400 md:text-[18px]">
                {t(step.copy)}
              </p>
            </div>
            <div className="mt-auto">
              <StepVisualView visual={step.visual} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
