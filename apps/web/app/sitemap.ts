import type { MetadataRoute } from "next";

const BASE_URL = "https://narrativee.com";

/** Public, indexable pages only; auth and app routes are blocked in robots.ts. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE_URL}/pets`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/pricing`, changeFrequency: "monthly", priority: 0.9 },
    {
      url: `${BASE_URL}/competitor-ad-check`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/meta-ad-sizes`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/guides/pet-food-advertising`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    { url: `${BASE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
