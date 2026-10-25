"use client";

import { useLanguage } from "../providers/language-context";

interface Contrast {
  readonly usual: string;
  readonly narrativee: string;
}

const CONTRASTS: readonly Contrast[] = [
  {
    usual: "A blank prompt",
    narrativee: "Competitor ads ranked by reach and run time",
  },
  {
    usual: "An angle you guess",
    narrativee: "3 to 5 angles, each with its source",
  },
  {
    usual: "A brief to write",
    narrativee: "An objective and a product",
  },
  {
    usual: "Copy written after the visual",
    narrativee: "Meta ad copy with every ad",
  },
];

/** Contrasts the usual way of making ads with what Narrativee starts from, row by row. */
export default function PromiseContrast(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      id="solution"
      className="mb-[110px] scroll-mt-24 md:mb-[155px]"
      aria-labelledby="solution-title"
    >
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-6">
        <h2
          id="solution-title"
          className="m-0 max-w-[420px] text-4xl font-medium leading-[1.15] tracking-[-0.035em] text-[#171717] md:text-[calc(2.75rem+1px)]"
        >
          {t("Ads with a reason to work")}
        </h2>
        <p className="m-0 max-w-[690px] text-[20px] font-medium leading-[1.5] tracking-[-0.02em] text-[#595959] md:text-[23px]">
          {t(
            "An ad that keeps running for months is an ad a competitor keeps paying for. Narrativee starts from those ads, not from a blank page.",
          )}
        </p>
      </div>

      <dl className="m-0 mt-12 grid grid-cols-1 gap-y-6 md:mt-16 md:grid-cols-2 md:gap-x-6 md:gap-y-7">
        <dt className="hidden text-sm font-medium text-[#737373] md:block">
          {t("The usual way")}
        </dt>
        <dd className="m-0 hidden text-sm font-medium text-[#737373] md:block">
          {t("With Narrativee")}
        </dd>
        {CONTRASTS.map((contrast) => (
          <div key={contrast.usual} className="contents">
            <dt className="text-[17px] font-medium text-[#737373] line-through decoration-[#a3a3a3] md:text-[20px]">
              {t(contrast.usual)}
            </dt>
            <dd className="m-0 -mt-4 text-[20px] font-[550] leading-[1.3] tracking-[-0.02em] text-[#171717] md:mt-0 md:text-[24px]">
              {t(contrast.narrativee)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
