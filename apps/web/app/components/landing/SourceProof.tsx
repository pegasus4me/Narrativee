import { ArrowDown, ArrowRight } from "lucide-react";
import { useLanguage } from "../providers/language-context";
import MediaSlot from "./MediaSlot";
import SectionHeading from "./SectionHeading";
import { SOURCE_PROOF } from "./landing-content";

const CARD =
  "rounded-2xl border border-[#e5e5e5] bg-white p-3 dark:border-white/10 dark:bg-[#17181b]";
const CAPTION = "m-0 mt-3 px-1 text-sm text-[#525252] dark:text-zinc-400";

function FlowArrow(): React.ReactNode {
  return (
    <div aria-hidden="true" className="flex justify-center text-[#a3a3a3]">
      <ArrowDown className="size-5 md:hidden" />
      <ArrowRight className="hidden size-5 md:block" />
    </div>
  );
}

/** Shows one ad traced back to the competitor ad and angle it came from. */
export default function SourceProof(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      aria-labelledby="source-proof-title"
      className="relative left-1/2 w-screen -translate-x-1/2 bg-[#f7f7f7] py-20 dark:bg-[#121214] md:py-28"
    >
      <div className="mx-auto w-[calc(100%-48px)] max-w-[1040px]">
        <SectionHeading
          id="source-proof-title"
          eyebrow="Every ad has a source"
          title="Built on the pet ads already winning"
          subtitle="Each angle traces back to real pet ads in your category, so you know why an ad should work before you spend on it."
        />
        <div className="mt-14 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <figure className={`${CARD} m-0`}>
            <MediaSlot
              slot={SOURCE_PROOF.competitorAd}
              sizes="(min-width: 768px) 30vw, 100vw"
              className="aspect-[4/5]"
            />
            <figcaption className={CAPTION}>
              {t(SOURCE_PROOF.competitorStats)}
            </figcaption>
          </figure>
          <FlowArrow />
          <div className={`${CARD} flex flex-col justify-center p-6`}>
            <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
              {t("Angle")}
            </p>
            <p className="m-0 mt-2 text-[22px] font-medium leading-[1.25] tracking-[-0.02em]">
              {t(SOURCE_PROOF.angle)}
            </p>
            <p className="m-0 mt-3 text-sm text-[#525252] dark:text-zinc-400">
              {t(SOURCE_PROOF.angleSource)}
            </p>
          </div>
          <FlowArrow />
          <figure className={`${CARD} m-0 border-2 border-tertiary`}>
            <MediaSlot
              slot={SOURCE_PROOF.yourAd}
              sizes="(min-width: 768px) 30vw, 100vw"
              className="aspect-[4/5]"
            />
            <figcaption className={CAPTION}>
              {t("Your brand, with the ad copy")}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
