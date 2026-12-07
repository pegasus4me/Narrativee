import type { MetadataRoute } from "next";
import { PET_AD_BRANDS } from "./components/pet-ads/pet-ad-brands";

const BASE_URL = "https://narrativee.com";

/** Public, indexable pages only; auth and app routes are blocked in robots.ts. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE_URL}/pets`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/pricing`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/pet-ads`, changeFrequency: "weekly", priority: 0.8 },
    ...PET_AD_BRANDS.map((brand) => ({
      url: `${BASE_URL}/pet-ads/${brand.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    { url: `${BASE_URL}/meta-ad-sizes`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/guides/pet-food-advertising`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/guides/pet-brand-marketing`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/guides/dog-food-ads`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
