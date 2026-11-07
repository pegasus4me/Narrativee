import { API_URL } from "../api-config";

/** One live static ad from a pet brand, as the public gallery endpoint returns it. */
export interface PetAd {
  readonly id: string;
  readonly text: string;
  readonly imageUrl: string;
  readonly sourceUrl: string;
  readonly startedAt: string | null;
  readonly platforms: readonly string[];
}

const REVALIDATE_SECONDS = 86400;

/**
 * Reads a brand's live ads for its gallery page, re-fetched at most once a day.
 * Resolves to an empty list on failure so the page still renders its notes.
 */
export async function fetchPetAds(slug: string): Promise<readonly PetAd[]> {
  try {
    const response = await fetch(
      `${API_URL}/public/pet-ads/${encodeURIComponent(slug)}`,
      { next: { revalidate: REVALIDATE_SECONDS } },
    );
    if (!response.ok) return [];
    const body: unknown = await response.json();
    return isPetAdList(body) ? body.ads : [];
  } catch {
    return [];
  }
}

function isPetAdList(value: unknown): value is { ads: PetAd[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "ads" in value &&
    Array.isArray(value.ads)
  );
}
