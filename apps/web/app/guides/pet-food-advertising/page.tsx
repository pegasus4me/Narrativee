import type { Metadata } from "next";
import Link from "next/link";
import MarketingShell from "../../components/commons/MarketingShell";
import { PetAdsCta } from "../../components/pet-ads";
import {
  GUIDE_INTRO,
  GUIDE_SECTIONS,
  GUIDE_UPDATED_ON,
} from "./pet-food-advertising-guide";

export const metadata: Metadata = {
  title: "Pet food advertising on Meta: a guide for pet brands",
  description:
    "How pet food brands can plan static Facebook and Instagram ads: owner-first angles, layout, claims to be careful with, and how to learn from ads that keep running.",
  alternates: { canonical: "/guides/pet-food-advertising" },
  openGraph: {
    title: "Pet food advertising on Meta | Narrativee",
    url: "/guides/pet-food-advertising",
  },
};

/** Long-form guide for pet food brands planning Meta static ads. */
export default function PetFoodAdvertisingPage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 md:pt-24">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          Guide · Updated {GUIDE_UPDATED_ON}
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
          aria-labelledby={`${section.id}-title`}
          className="mt-12 max-w-[720px]"
        >
          <h2
            id={`${section.id}-title`}
            className="m-0 text-3xl font-semibold tracking-[-0.03em]"
          >
            {section.title}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="m-0 mt-4 text-[#525252]">
              {paragraph}
            </p>
          ))}
          {section.bullets && (
            <ul className="m-0 mt-4 list-disc space-y-2 pl-5 text-[#525252]">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="mt-12 max-w-[720px] text-[#525252]">
        See real examples in the{" "}
        <Link href="/pet-ads" className="font-semibold text-[#171717] underline">
          pet ad gallery
        </Link>
        , check{" "}
        <Link href="/meta-ad-sizes" className="font-semibold text-[#171717] underline">
          Meta ad sizes
        </Link>{" "}
        before you export, or read about{" "}
        <Link href="/pets" className="font-semibold text-[#171717] underline">
          Narrativee for pet brands
        </Link>
        .
      </p>
      <PetAdsCta />
    </MarketingShell>
  );
}
