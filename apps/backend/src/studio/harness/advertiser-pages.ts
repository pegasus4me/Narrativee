import type { AdReference } from "../../ad-references/ad-references.types";

const MAX_BRAND_PAGES = 5;

function words(value: string): string[] {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Returns the IDs of the pages in keyword results whose name starts with the searched brand,
 * busiest first. Keyword search matches ad text, so "Perrier" also returns Perrier-Jouët or
 * stores quoting the brand; the brand's own pages are the ones named after it.
 */
export function brandPageIds(
  ads: readonly AdReference[],
  brand: string,
): string[] {
  const brandWords = words(brand);
  if (!brandWords.length) return [];
  const counts = new Map<string, number>();
  for (const ad of ads) {
    if (!ad.pageId) continue;
    const pageWords = words(ad.advertiser);
    if (brandWords.every((word, index) => pageWords[index] === word))
      counts.set(ad.pageId, (counts.get(ad.pageId) ?? 0) + 1);
  }
  return [...counts]
    .sort(([, a], [, b]) => b - a)
    .slice(0, MAX_BRAND_PAGES)
    .map(([pageId]) => pageId);
}
