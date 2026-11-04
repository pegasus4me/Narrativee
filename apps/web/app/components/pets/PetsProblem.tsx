import SectionHeading from "../landing/SectionHeading";
import { useLanguage } from "../providers/language-context";
import { ALTERNATIVES, PAIN_POINTS } from "./pets-content";

/** The stale-ads problem in a pet founder's words, and why today's options fall short. */
export default function PetsProblem(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      id="problem"
      aria-labelledby="pets-problem-title"
      className="scroll-mt-24 py-20 md:py-28"
    >
      <SectionHeading
        id="pets-problem-title"
        eyebrow="The problem"
        title="Your ads go stale faster than your agency delivers"
        subtitle="Treats, chews and food sell on repeat, so your ads run all year. That means you need new ones all the time."
      />
      <ul className="m-0 mt-14 grid list-none gap-6 p-0 md:grid-cols-3">
        {PAIN_POINTS.map((pain) => (
          <li
            key={pain.title}
            className="rounded-3xl border border-[#e5e5e5] p-6 md:p-8"
          >
            <h3 className="m-0 text-2xl font-medium tracking-[-0.03em]">
              {t(pain.title)}
            </h3>
            <p className="m-0 mt-3 text-[17px] leading-[1.5] text-[#525252]">
              {t(pain.copy)}
            </p>
          </li>
        ))}
      </ul>
      <dl className="m-0 mt-10 divide-y divide-[#e5e5e5] rounded-3xl bg-[#f7f7f7] px-6 md:px-8">
        {ALTERNATIVES.map((option) => (
          <div
            key={option.name}
            className="flex flex-col gap-1 py-5 md:flex-row md:gap-8"
          >
            <dt className="text-[17px] font-semibold md:w-56 md:shrink-0">
              {t(option.name)}
            </dt>
            <dd className="m-0 text-[17px] leading-[1.5] text-[#525252]">
              {t(option.shortfall)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
