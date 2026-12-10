import type { AdReference } from "../../ad-references/ad-references.types";
import type {
  AdAccountSummary,
  AdConcept,
  ConceptStatus,
} from "./ad-concepts.types";

const DAY_MS = 86_400_000;
const CONCEPT_KEY_CHARS = 200;
const EXCERPT_CHARS = 400;
const WAVE_GAP_DAYS = 7;
const PROVEN_MIN_DAYS = 60;
const LONG_RUNNER_DAYS = 90;
const SCALING_MAX_AGE_DAYS = 21;
const TESTING_MAX_AGE_DAYS = 14;
const TOP_DELIVERY_SHARE = 0.33;
const SCALE_MIN_COPIES = 3;
// Meta's top few impression slots are a push signal on their own.
const HOT_RANK = 5;
const CADENCE_WEEKS = 12;
const TOP_LANDING_PAGES = 6;
const CREATOR_MARKERS = /(^\s*ad\s*\||#ad\b|#partner|paid partnership)/i;

/** One ad as the scoring reads it: its place in Meta's impression order and its age. */
interface ScoredAd {
  readonly ad: AdReference;
  readonly rank: number;
  readonly startMs: number;
  readonly ageDays: number;
  readonly isCreatorStyle: boolean;
}

const normalize = (text: string): string =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function landingPage(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "") || "/"}`;
  } catch {
    return null;
  }
}

/** Ads in the provider's impression order; ads without a readable start date are left out. */
function scoreAds(ads: readonly AdReference[], now: number): ScoredAd[] {
  return ads.flatMap((ad, index) => {
    const startMs = ad.startedAt ? Date.parse(ad.startedAt) : Number.NaN;
    if (Number.isNaN(startMs)) return [];
    return [
      {
        ad,
        rank: index + 1,
        startMs,
        ageDays: Math.max(0, Math.floor((now - startMs) / DAY_MS)),
        isCreatorStyle: Boolean(ad.isPartnership) || CREATOR_MARKERS.test(ad.text),
      },
    ];
  });
}

/** Launches more than WAVE_GAP_DAYS apart count as separate waves. */
export function launchWaves(startTimes: readonly number[]): number {
  const sorted = [...startTimes].sort((a, b) => a - b);
  return sorted.reduce(
    (waves, time, index) =>
      index > 0 && time - sorted[index - 1] > WAVE_GAP_DAYS * DAY_MS ? waves + 1 : waves,
    1,
  );
}

type ConceptSignals = Pick<
  AdConcept,
  "bestRank" | "copies" | "ads" | "oldestDays" | "newestDays" | "waves"
>;

/** Reads the signals into a status; delivery and longevity outrank everything else. */
export function classify(concept: ConceptSignals, fetched: number): ConceptStatus {
  const isTop = concept.bestRank <= Math.max(1, Math.ceil(fetched * TOP_DELIVERY_SHARE));
  const isScaled = concept.copies >= SCALE_MIN_COPIES;
  const isRecent = concept.newestDays <= SCALING_MAX_AGE_DAYS;
  if (concept.oldestDays >= PROVEN_MIN_DAYS && (isTop || isScaled || concept.waves >= 2))
    return "proven";
  if (isRecent && (concept.bestRank <= HOT_RANK || (isTop && (isScaled || concept.ads >= 2))))
    return "scaling";
  if (concept.oldestDays >= LONG_RUNNER_DAYS) return "long_runner";
  if (concept.oldestDays <= TESTING_MAX_AGE_DAYS && !isTop) return "testing";
  return "steady";
}

function score(concept: ConceptSignals, fetched: number): number {
  const delivery = 1 - (concept.bestRank - 1) / Math.max(1, fetched);
  const longevity = Math.min(concept.oldestDays / 180, 1);
  const scale = Math.min(concept.copies / 10, 1);
  const relaunch = Math.min((concept.waves - 1) / 2, 1);
  return Math.round((0.4 * delivery + 0.3 * longevity + 0.2 * scale + 0.1 * relaunch) * 1000) / 1000;
}

function mostCommon(values: readonly (string | null)[], limit: number): string[] {
  const counts = countBy(values.filter((value): value is string => Boolean(value)));
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value]) => value);
}

function countBy(values: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}

function buildConcept(members: readonly ScoredAd[], fetched: number): AdConcept {
  const lead = members.reduce((best, item) => (item.rank < best.rank ? item : best));
  const signals: ConceptSignals = {
    ads: members.length,
    copies: members.reduce((sum, item) => sum + (item.ad.copies ?? 1), 0),
    bestRank: lead.rank,
    oldestDays: Math.max(...members.map((item) => item.ageDays)),
    newestDays: Math.min(...members.map((item) => item.ageDays)),
    waves: launchWaves(members.map((item) => item.startMs)),
  };
  return {
    ...signals,
    leadAdId: lead.ad.id,
    libraryUrl: lead.ad.sourceUrl,
    text: lead.ad.text.slice(0, EXCERPT_CHARS),
    status: classify(signals, fetched),
    score: score(signals, fetched),
    formats: [...new Set(members.map((item) => item.ad.format ?? "UNKNOWN"))].sort(),
    landingPages: mostCommon(members.map((item) => landingPage(item.ad.landingUrl)), 3),
    cta: lead.ad.cta ?? null,
    isCreatorStyle: members.some((item) => item.isCreatorStyle),
    imageUrl: lead.ad.imageUrl,
  };
}

/**
 * Groups an advertiser's active ads (in Meta's impression order) into concepts, one per
 * message, and scores each on longevity, delivery rank, scale and relaunches.
 */
export function buildAdConcepts(ads: readonly AdReference[], now: number): AdConcept[] {
  const groups = new Map<string, ScoredAd[]>();
  for (const item of scoreAds(ads, now)) {
    const key = normalize(item.ad.text).slice(0, CONCEPT_KEY_CHARS) || `id:${item.ad.id}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()]
    .map((members) => buildConcept(members, ads.length))
    .sort((a, b) => b.score - a.score);
}

const share = (part: number, whole: number): number =>
  Math.round((part / Math.max(1, whole)) * 100) / 100;

function ageBucket(days: number): string {
  if (days <= 14) return "0-14d";
  if (days <= 30) return "15-30d";
  if (days <= 90) return "31-90d";
  return "90d+";
}

/** Account-level patterns: launch rhythm, ad ages, format and creator mix, pushed pages. */
export function summarizeAccount(
  ads: readonly AdReference[],
  concepts: readonly AdConcept[],
  now: number,
): AdAccountSummary {
  const scored = scoreAds(ads, now);
  const winners = concepts.filter((c) => c.status === "proven" || c.status === "scaling");
  const weeks = countBy(scored.map((item) => String(Math.floor(item.ageDays / 7))));
  const landings = countBy(
    scored.flatMap((item) => landingPage(item.ad.landingUrl) ?? []),
  );
  return {
    analyzedAds: scored.length,
    concepts: concepts.length,
    statusCounts: countBy(concepts.map((c) => c.status)),
    launchesPerWeek: Array.from({ length: CADENCE_WEEKS }, (_, week) => weeks[week] ?? 0),
    ageBuckets: countBy(scored.map((item) => ageBucket(item.ageDays))),
    formatMixAll: countBy(scored.map((item) => item.ad.format ?? "UNKNOWN")),
    formatMixWinners: countBy(winners.flatMap((c) => c.formats)),
    creatorShareAll: share(scored.filter((item) => item.isCreatorStyle).length, scored.length),
    creatorShareWinners: share(winners.filter((c) => c.isCreatorStyle).length, winners.length),
    topLandingPages: Object.entries(landings)
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_LANDING_PAGES)
      .map(([page, count]) => ({ page, ads: count })),
  };
}
