import Link from "next/link";
import { PET_AD_BRANDS } from "./pet-ad-brands";

/** Grid of links to every brand page in the gallery, optionally leaving one out. */
export default function PetAdBrandLinks({
  excludeSlug,
}: Readonly<{ excludeSlug?: string }>): React.ReactNode {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 md:grid-cols-3">
      {PET_AD_BRANDS.filter((brand) => brand.slug !== excludeSlug).map(
        (brand) => (
          <li key={brand.slug}>
            <Link
              href={`/pet-ads/${brand.slug}`}
              className="block h-full rounded-2xl border border-[#ececec] p-5 hover:border-[#171717]"
            >
              <span className="block text-lg font-semibold">
                {brand.name} ads
              </span>
              <span className="mt-1 block text-sm text-[#747474]">
                {brand.category} · {brand.pets}
              </span>
            </Link>
          </li>
        ),
      )}
    </ul>
  );
}
