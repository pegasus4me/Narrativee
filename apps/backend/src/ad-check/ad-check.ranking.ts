import type { AdReference } from "../ad-references/ad-references.types";
import type { RankedAd } from "./ad-check.types";

const DAY_MS = 86_400_000;
const TEXT_KEY_CHARS = 200;
const TEXT_EXCERPT_CHARS = 280;

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Whole days between Meta's start date and now, or null when the date is missing or in the future. */
export function daysLive(startedAt: string | null | undefined, now: number): number | null {
  if (!startedAt) return null;
  const start = Date.parse(startedAt);
  if (Number.isNaN(start) || start > now) return null;
  return Math.floor((now - start) / DAY_MS);
}

/**
 * Ranks a page's ads by longest running. Ads sharing the same text count as one ad with
 * several versions, so the ranking shows distinct ideas rather than copies. Ads without a
 * start date are left out, because their days live cannot be computed.
 */
export function rankAds(ads: readonly AdReference[], now: number): Omit<RankedAd, "angle">[] {
  const groups = new Map<string, Omit<RankedAd, "angle">>();
  for (const ad of ads) {
    const days = daysLive(ad.startedAt, now);
    if (days === null || !ad.startedAt) continue;
    const textKey = normalize(ad.text).slice(0, TEXT_KEY_CHARS);
    const key = textKey || `id:${ad.id}`;
    const existing = groups.get(key);
    const candidate = {
      id: ad.id,
      sourceUrl: ad.sourceUrl,
      text: ad.text.slice(0, TEXT_EXCERPT_CHARS),
      startedAt: ad.startedAt,
      daysLive: days,
      versions: (existing?.versions ?? 0) + 1,
    };
    groups.set(
      key,
      existing && existing.daysLive >= days
        ? { ...existing, versions: candidate.versions }
        : candidate,
    );
  }
  return [...groups.values()].sort((a, b) => b.daysLive - a.daysLive);
}
