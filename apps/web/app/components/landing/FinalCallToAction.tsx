"use client";

import { useLanguage } from "../providers/language-context";
import StartCreatingLink from "./StartCreatingLink";

/** Closing call to action: the promise restated, with the website field to start. */
export default function FinalCallToAction(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      id="get-started"
      className="mb-[110px] scroll-mt-24 text-center md:mb-[155px]"
      aria-labelledby="get-started-title"
    >
      <h2
        id="get-started-title"
        className="mx-auto m-0 max-w-[760px] text-[calc(clamp(2.25rem,4.5vw,3.75rem)+1px)] font-medium leading-[1.1] tracking-[-0.045em] text-[#171717]"
      >
        {t("Your next campaign, ready to launch.")}
      </h2>
      <p className="mx-auto mt-5 max-w-[560px] text-[19px] font-medium leading-[1.5] tracking-[-0.02em] text-[#595959] md:text-[21px]">
        {t(
          "Bring your website. Leave with ads built on what your market already responds to.",
        )}
      </p>
      <div className="mx-auto mt-8 w-full max-w-xl">
        <StartCreatingLink
          location="footer"
          websiteInput
          className="inline-flex items-center rounded-full px-6 py-3 text-base font-semibold text-white"
        >
          {t("Start my first campaign →")}
        </StartCreatingLink>
      </div>
    </section>
  );
}
