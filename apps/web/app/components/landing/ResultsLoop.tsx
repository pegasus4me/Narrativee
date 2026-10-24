"use client";

import { useLanguage } from "../providers/language-context";

interface LoopStep {
  readonly word: string;
  readonly copy: string;
}

const LOOP: readonly LoopStep[] = [
  {
    word: "Launch.",
    copy: "Run your ads on Meta as usual.",
  },
  {
    word: "Measure.",
    copy: "Spend, purchases and ROAS come back for every creative, every day.",
  },
  {
    word: "Keep.",
    copy: "Your next campaign starts from the angles that sold.",
  },
];

/** The launch → measure → keep loop that Meta results tracking closes. */
export default function ResultsLoop(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      className="mb-[110px] scroll-mt-24 md:mb-[155px]"
      aria-labelledby="results-title"
    >
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-6">
        <h2
          id="results-title"
          className="m-0 max-w-[420px] text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]"
        >
          {t("See which ads actually work")}
        </h2>
        <p className="m-0 max-w-[690px] text-[20px] font-medium leading-[1.5] tracking-[-0.02em] text-[#595959] md:text-[23px]">
          {t(
            "Connect your Meta ad account in read-only mode. Narrativee matches each ad to the creative it made.",
          )}
        </p>
      </div>

      <ol className="m-0 mt-12 grid list-none grid-cols-1 gap-8 p-0 md:mt-16 md:grid-cols-3 md:gap-6">
        {LOOP.map((step) => (
          <li key={step.word}>
            <span className="block text-[44px] font-medium leading-none tracking-[-0.045em] text-[#171717] md:text-[clamp(2rem,3.6vw,3.5rem)]">
              {t(step.word)}
            </span>
            <p className="m-0 mt-3 max-w-[300px] text-[17px] font-medium leading-[1.45] text-[#737373]">
              {t(step.copy)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
