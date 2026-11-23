import type { Metadata } from "next";
import Link from "next/link";
import MarketingShell from "../../components/commons/MarketingShell";
import { PetAdsCta } from "../../components/pet-ads";
import {
  GUIDE_INTRO,
  GUIDE_SECTIONS,
  GUIDE_UPDATED_ON,
} from "./pet-brand-marketing-guide";

export const metadata: Metadata = {
  title: "Pet brand marketing: a practical plan for Meta ads",
  description:
    "A practical plan for pet brands: know your buyer, make one promise per product, test static Meta ads, and decide between an agency, freelancer or in-house.",
  alternates: { canonical: "/guides/pet-brand-marketing" },
  openGraph: {
    title: "Pet brand marketing guide | Narrativee",
    url: "/guides/pet-brand-marketing",
  },
};

/** Long-form guide for pet brands planning their marketing on Meta. */
export default function PetBrandMarketingPage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 md:pt-24">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          Guide · Updated {GUIDE_UPDATED_ON}
        </p>
        <h1 className="m-0 mt-4 text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
          Pet brand marketing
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
