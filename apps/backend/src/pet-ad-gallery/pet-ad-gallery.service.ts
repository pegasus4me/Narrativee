import type { AdReference } from "../ad-references/ad-references.types";
import { PET_AD_BRAND_PAGES, isPetAdBrandSlug } from "./pet-ad-brands";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_ADS_PER_BRAND = 12;

/** One static ad as the public gallery shows it. */
export interface GalleryAd {
  readonly id: string;
  readonly text: string;
  readonly imageUrl: string;
  readonly sourceUrl: string;
  readonly startedAt: string | null;
  readonly platforms: readonly string[];
}

type LoadPageAds = (pageId: string) => Promise<AdReference[]>;

/** Keeps static image ads only, since the gallery is about static creative. */
function toGalleryAds(ads: readonly AdReference[]): GalleryAd[] {
  return ads
    .flatMap((ad) =>
      ad.imageUrl && !ad.videoUrl
        ? [
            {
              id: ad.id,
              text: ad.text,
              imageUrl: ad.imageUrl,
              sourceUrl: ad.sourceUrl,
              startedAt: ad.startedAt ?? null,
              platforms: ad.platforms ?? [],
            },
          ]
        : [],
    )
    .slice(0, MAX_ADS_PER_BRAND);
}

/**
 * Builds the gallery reader: one provider call per brand per 12 hours, shared by concurrent
 * requests. Resolves null for a brand outside the allow-list.
 */
export function createPetAdGallery(
  loadPageAds: LoadPageAds,
  now: () => number = Date.now,
): (slug: string) => Promise<GalleryAd[] | null> {
  const cache = new Map<string, { expires: number; ads: Promise<GalleryAd[]> }>();
  return async (slug) => {
    if (!isPetAdBrandSlug(slug)) return null;
    const cached = cache.get(slug);
    if (cached && cached.expires > now()) return cached.ads;
    const ads = loadPageAds(PET_AD_BRAND_PAGES[slug]).then(toGalleryAds);
    cache.set(slug, { expires: now() + CACHE_TTL_MS, ads });
    // A failed load must not be served from cache for 12 hours.
    ads.catch(() => cache.delete(slug));
    return ads;
  };
}
