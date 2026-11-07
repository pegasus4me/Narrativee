import { StartCreatingLink } from "../landing";
import { useLanguage } from "../providers/language-context";
import { PILOT_EMAIL } from "./pets-content";

const PILOT_SUBJECT = "Pet brand pilot";

/** Closing call to action: self-serve trial, or a hands-on pilot by email. */
export default function PetsPilot(): React.ReactNode {
  const { t } = useLanguage();
  const pilotHref = `mailto:${PILOT_EMAIL}?subject=${encodeURIComponent(PILOT_SUBJECT)}`;
  return (
    <section
      id="pilot"
      aria-labelledby="pets-pilot-title"
      className="scroll-mt-24 py-20 md:py-28"
    >
      <div className="rounded-[32px] bg-[#171717] px-6 py-14 text-center text-white md:px-16 md:py-20">
        <h2
          id="pets-pilot-title"
          className="m-0 text-[36px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[56px]"
        >
          {t("Get your Q4 pet ads ready this week")}
        </h2>
        <p className="mx-auto m-0 mt-5 max-w-[600px] text-[19px] leading-[1.5] text-[#d4d4d4]">
          {t(
            "Start a free trial with your website, or ask for a pilot: we build your first campaign with you and compare it to your current best ads.",
          )}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <StartCreatingLink
            location="pets-pilot"
            className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
          >
            {t("Start free →")}
          </StartCreatingLink>
          <a
            href={pilotHref}
            className="inline-flex items-center rounded-full border border-white/30 px-6 py-4 text-base font-semibold text-white hover:bg-white/10"
          >
            {t("Ask for a pilot")}
          </a>
        </div>
      </div>
    </section>
  );
}
