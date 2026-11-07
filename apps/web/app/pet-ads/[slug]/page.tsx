import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import MarketingShell from "../../components/commons/MarketingShell";
import {
  PET_AD_BRANDS,
  PetAdBrandLinks,
  PetAdCard,
  PetAdsCta,
  findPetAdBrand,
} from "../../components/pet-ads";
import { fetchPetAds } from "@/lib/api/pet-ads";

// Ads rotate daily; the page and its ad list are rebuilt at most once a day.
export const revalidate = 86400;
export const dynamicParams = false;

type Params = Promise<{ slug: string }>;

/** Builds one page per gallery brand at deploy time. */
export function generateStaticParams(): { slug: string }[] {
  return PET_AD_BRANDS.map((brand) => ({ slug: brand.slug }));
}

/** Title and description aimed at "<brand> ads" searches. */
export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const brand = findPetAdBrand((await params).slug);
  if (!brand) return {};
  const path = `/pet-ads/${brand.slug}`;
  return {
    title: `${brand.name} ads: the Meta ads they're running now`,
    description: `See the static Facebook and Instagram ads ${brand.name} is running right now, refreshed daily from the Meta Ad Library, plus angles to try for your own pet brand.`,
    alternates: { canonical: path },
    openGraph: { title: `${brand.name} ads | Narrativee`, url: path },
  };
}

/** One brand's live ads, what the brand sells, and angles a smaller brand could test. */
export default async function PetAdBrandPage({
  params,
}: {
  params: Params;
}): Promise<React.ReactNode> {
  const brand = findPetAdBrand((await params).slug);
  if (!brand) notFound();
  const ads = await fetchPetAds(brand.slug);
  const adLibrarySearch = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(brand.name)}`;

  return (
    <MarketingShell>
      <nav aria-label="Breadcrumb" className="pt-10 text-sm text-[#747474]">
        <Link href="/pet-ads" className="hover:text-[#171717]">
          Pet ads
        </Link>{" "}
        / {brand.name}
      </nav>
      <header className="pt-6 pb-10">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          {brand.category} · {brand.pets}
        </p>
        <h1 className="m-0 mt-3 text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
          {brand.name} ads
        </h1>
        <p className="mt-4 max-w-[680px] text-lg text-[#525252]">
          The static Facebook and Instagram ads {brand.name} is running right
          now, pulled from the Meta Ad Library and refreshed daily.
        </p>
      </header>

      <section aria-labelledby="live-ads-title">
        <h2 id="live-ads-title" className="sr-only">
          Live {brand.name} ads
        </h2>
        {ads.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {ads.map((ad) => (
              <PetAdCard key={ad.id} ad={ad} brandName={brand.name} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-[#f5f5f5] p-6 text-[#525252]">
            {`We couldn't load ${brand.name}'s static ads right now.`}{" "}
            <a
              href={adLibrarySearch}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-semibold text-[#171717] underline"
            >
              Search them in the Meta Ad Library
            </a>
            .
          </p>
        )}
      </section>

      <section aria-labelledby="about-title" className="mt-16 grid gap-10 md:grid-cols-2">
        <div>
          <h2 id="about-title" className="m-0 text-2xl font-semibold tracking-[-0.03em]">
            About {brand.name}
          </h2>
          <p className="m-0 mt-3 text-[#525252]">{brand.about}</p>
        </div>
        <div>
          <h2 className="m-0 text-2xl font-semibold tracking-[-0.03em]">
            Angles to try for your own pet brand
          </h2>
          <ul className="m-0 mt-3 list-disc space-y-2 pl-5 text-[#525252]">
            {brand.anglesToTry.map((angle) => (
              <li key={angle}>{angle}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="more-brands-title" className="mt-16">
        <h2 id="more-brands-title" className="m-0 mb-6 text-2xl font-semibold tracking-[-0.03em]">
          More pet brand ads
        </h2>
        <PetAdBrandLinks excludeSlug={brand.slug} />
      </section>
      <PetAdsCta />
    </MarketingShell>
  );
}
