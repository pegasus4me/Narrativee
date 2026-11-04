import { cn } from "@/lib/utils";
import { useLanguage } from "../providers/language-context";
import MediaSlot from "./MediaSlot";
import SectionHeading from "./SectionHeading";
import { WORKFLOW_STEPS } from "./landing-content";
import { Sticker } from "./stickers/Sticker";
import { brand } from "./stickers/fun";
import { useActiveStep } from "./use-active-step";

const SCREENSHOT_SIZES = "(min-width: 768px) 50vw, 100vw";
const STICKER_PALETTE = brand("#ff78e4", "#cc48b5");

/**
 * The five stages of the ad workflow. On desktop the screenshot stays pinned
 * and switches to the step crossing the middle of the screen.
 */
export default function HowItWorks(): React.ReactNode {
  const { t } = useLanguage();
  const { activeIndex, stepRef } = useActiveStep();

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
      <div className="mt-14 grid gap-14 md:mt-8 md:grid-cols-2">
        <ol className="m-0 flex list-none flex-col gap-16 p-0 md:gap-0">
          {WORKFLOW_STEPS.map((step, index) => (
            <li
              key={step.title}
              ref={stepRef(index)}
              className={cn(
                "transition-opacity duration-500 motion-reduce:transition-none md:flex md:min-h-[70vh] md:flex-col md:justify-center",
                index !== activeIndex && "md:opacity-25",
              )}
            >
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
              <MediaSlot
                slot={step.screenshot}
                sizes={SCREENSHOT_SIZES}
                className="mt-6 aspect-[16/10] w-full md:hidden"
              />
            </li>
          ))}
        </ol>
        {/* Pinned on desktop; every screenshot is stacked here and only the active one shows. */}
        <div aria-hidden="true" className="hidden md:block">
          <div className="sticky top-[15vh] flex h-[70vh] items-center">
            <div className="relative aspect-[16/10] w-full">
              {WORKFLOW_STEPS.map((step, index) => (
                <MediaSlot
                  key={step.title}
                  slot={step.screenshot}
                  sizes={SCREENSHOT_SIZES}
                  className={cn(
                    "absolute inset-0 transition-[opacity,scale] duration-500 motion-reduce:transition-none",
                    index === activeIndex
                      ? "scale-100 opacity-100"
                      : "scale-[0.97] opacity-0",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
