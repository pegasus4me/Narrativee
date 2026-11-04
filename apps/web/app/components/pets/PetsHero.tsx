import { StartCreatingLink } from "../landing";
import { useLanguage } from "../providers/language-context";

/** Opening promise for pet brands, with the website field that starts a trial. */
export default function PetsHero(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      id="top"
      aria-labelledby="pets-hero-title"
      className="mx-auto flex w-[calc(100%-48px)] max-w-[960px] flex-col items-center pt-16 pb-16 text-center md:pt-24"
    >
      <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
        {t("For pet brands on Meta")}
      </p>
      <h1
        id="pets-hero-title"
        className="m-0 mt-4 text-[clamp(2.75rem,6.5vw,5.25rem)] font-semibold leading-[1.08] tracking-[-0.045em]"
      >
        {t("Fresh Meta ads for your pet brand, without the agency")}
      </h1>
      <p className="mx-auto mt-6 max-w-[640px] text-[19px] font-semibold tracking-[-0.025em] text-[#525252] md:text-[23px]">
        {t(
          "On-brand static ads built from the pet ads already winning in your category. No briefs, no chasing, no rounds of changes.",
        )}
      </p>
      <div className="mt-8 w-full max-w-xl">
        <StartCreatingLink
          location="pets-hero"
          websiteInput
          className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
        >
          {t("Get my first pet ads →")}
        </StartCreatingLink>
      </div>
      <p className="m-0 mt-4 text-sm text-[#747474]">
        {t("Free trial. No card needed.")}
      </p>
    </section>
  );
}
