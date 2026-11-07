/**
 * Facebook page of each brand in the public pet ad gallery, keyed by the web page's slug.
 * The allow-list keeps the public endpoint from spending provider credits on arbitrary pages.
 * Keep the slugs in sync with apps/web/app/components/pet-ads/pet-ad-brands.ts.
 */
export const PET_AD_BRAND_PAGES = {
  "the-farmers-dog": "634050770016568",
  chewy: "179450065439629",
  barkbox: "264418603594198",
  "spot-and-tango": "833644703344115",
  smalls: "154448928295229",
  "wild-one": "1446656038723040",
  "open-farm": "614391685323748",
  "petlab-co": "177930899801067",
  "native-pet": "1708986049410202",
  jinx: "2012712129023317",
} as const satisfies Readonly<Record<string, string>>;

export type PetAdBrandSlug = keyof typeof PET_AD_BRAND_PAGES;

/** Narrows an untrusted slug to one of the gallery's brands. */
export function isPetAdBrandSlug(slug: string): slug is PetAdBrandSlug {
  return Object.prototype.hasOwnProperty.call(PET_AD_BRAND_PAGES, slug);
}
