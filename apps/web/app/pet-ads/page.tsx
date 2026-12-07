import type { Metadata } from "next";
import Link from "next/link";
import MarketingShell from "../components/commons/MarketingShell";
import { PET_AD_BRANDS, PetAdBrandLinks, PetAdsCta } from "../components/pet-ads";

export const metadata: Metadata = {
  title: "Pet ad examples: live Meta ads from top pet brands",
  description:
    "See the dog and cat ads The Farmer's Dog, Chewy, BarkBox, Smalls and other pet brands are running on Facebook and Instagram right now, refreshed daily.",
  alternates: { canonical: "/pet-ads" },
  openGraph: {
    title: "Pet ad examples from top pet brands | Narrativee",
    description:
      "Live Facebook and Instagram ads from leading dog and cat brands, refreshed daily.",
    url: "/pet-ads",
  },
};

const TIPS = [
  {
    title: "Look at what keeps running",
    copy: "Brands stop paying for ads that don't sell. An ad that has been live for weeks is usually earning its spend, so start with the oldest ones.",
  },
  {
    title: "Copy the angle, not the ad",
    copy: "Note the problem each ad solves and the proof it shows, then make that angle with your own product, photos and voice.",
  },
  {
    title: "Study your own category",
    copy: "A supplement brand and a toy brand sell different things. Spend most of your time on brands that sell to the same owner you do.",
  },
] as const;

/** Index of the pet ad gallery: one page per brand, each with its live Meta ads. */
export default function PetAdsPage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 text-center md:pt-24">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          Pet ad gallery · refreshed daily
        </p>
        <h1 className="m-0 mt-4 text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
          Pet ad examples from brands winning on Meta
        </h1>
        <p className="mx-auto mt-6 max-w-[640px] text-lg text-[#525252] md:text-xl">
          The static Facebook and Instagram ads {PET_AD_BRANDS.length} leading
          dog and cat brands are running right now, pulled from the Meta Ad
          Library. Pick a brand to see its ads.
        </p>
      </header>
      <section aria-labelledby="brands-title">
        <h2 id="brands-title" className="sr-only">
          Pet brands
        </h2>
        <PetAdBrandLinks />
      </section>
      <section aria-labelledby="tips-title" className="mt-16">
        <h2
          id="tips-title"
          className="m-0 text-3xl font-semibold tracking-[-0.03em]"
        >
          How to use these pet ads
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {TIPS.map((tip) => (
            <div key={tip.title}>
              <h3 className="m-0 text-lg font-semibold">{tip.title}</h3>
              <p className="m-0 mt-2 text-[#525252]">{tip.copy}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[#525252]">
          Selling dog or cat food? Read the{" "}
          <Link href="/guides/pet-food-advertising" className="font-semibold text-[#171717] underline">
            pet food advertising guide
          </Link>{" "}
          or the{" "}
          <Link href="/guides/pet-brand-marketing" className="font-semibold text-[#171717] underline">
            pet brand marketing guide
          </Link>
          , or learn{" "}
          <Link href="/guides/dog-food-ads" className="font-semibold text-[#171717] underline">
            how to study dog food and cat food ads
          </Link>
          .
        </p>
      </section>
      <PetAdsCta />
    </MarketingShell>
  );
}
