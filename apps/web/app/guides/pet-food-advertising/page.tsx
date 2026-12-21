import type { Metadata } from "next";
import Link from "next/link";
import MarketingShell from "../../components/commons/MarketingShell";
import {
  GUIDE_INTRO,
  GUIDE_SECTIONS,
  GUIDE_UPDATED_ON,
} from "./pet-food-advertising-content";

export const metadata: Metadata = {
  title: "Pet food advertising on Meta: a guide for pet brands",
  description:
    "How pet food and treat brands can plan, build and test Meta static ads: angles, claims to avoid, ad layout and a weekly testing routine.",
  alternates: { canonical: "/guides/pet-food-advertising" },
  openGraph: {
    title: "Pet food advertising on Meta | Narrativee",
    url: "/guides/pet-food-advertising",
  },
};

/** Static guide for pet food brands advertising on Meta. */
export default function PetFoodAdvertisingGuidePage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 md:pt-24">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          Updated {GUIDE_UPDATED_ON}
        </p>
        <h1 className="m-0 mt-4 text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
          Pet food advertising on Meta
        </h1>
        <p className="mt-6 max-w-[680px] text-lg text-[#525252] md:text-xl">
          {GUIDE_INTRO}
        </p>
      </header>

      {GUIDE_SECTIONS.map((section) => (
        <section
          key={section.id}
          aria-labelledby={section.id}
          className="mt-12 max-w-[680px]"
        >
          <h2
            id={section.id}
            className="m-0 text-3xl font-semibold tracking-[-0.03em]"
          >
            {section.title}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="m-0 mt-4 text-[#525252]">
              {paragraph}
            </p>
          ))}
          {section.bullets ? (
            <ul className="m-0 mt-4 list-disc space-y-2 pl-5 text-[#525252]">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}

      <p className="mt-12 max-w-[680px] text-[#525252]">
        Need the dimensions? See{" "}
        <Link href="/meta-ad-sizes" className="underline">
          Meta ad sizes
        </Link>
        . Working on pet brand ads? Read about{" "}
        <Link href="/pets" className="underline">
          Narrativee for pet brands
        </Link>
        .
      </p>
    </MarketingShell>
  );
}
