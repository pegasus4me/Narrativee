import SectionHeading from "../landing/SectionHeading";
import { useLanguage } from "../providers/language-context";
import { OFFER_ITEMS } from "./pets-content";

/** What a pet brand gets, limited to what the product does today. */
export default function PetsOffer(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <section
      id="offer"
      aria-labelledby="pets-offer-title"
      className="scroll-mt-24 py-20 md:py-28"
    >
      <SectionHeading
        id="pets-offer-title"
        eyebrow="What you get"
        title="Creative that keeps up with your spend"
        subtitle="The part of an agency you actually need, at a fraction of the retainer."
      />
      <ol className="m-0 mt-14 grid list-none gap-6 p-0 md:grid-cols-2">
        {OFFER_ITEMS.map((item, index) => (
          <li
            key={item.title}
            className="rounded-3xl border border-[#e5e5e5] p-6 md:p-8"
          >
            <span
              aria-hidden="true"
              className="text-sm font-semibold text-[#cc48b5]"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="m-0 mt-2 text-2xl font-medium tracking-[-0.03em]">
              {t(item.title)}
            </h3>
            <p className="m-0 mt-3 text-[17px] leading-[1.5] text-[#525252]">
              {t(item.copy)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
