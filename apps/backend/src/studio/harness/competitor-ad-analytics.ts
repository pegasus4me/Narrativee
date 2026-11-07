import {
  adCtas,
  adFormat,
  adHookLine,
  adOffers,
  adPhrases,
  adWords,
  isKeyword,
} from "./ad-copy-signals";
import type {
  AdAnalytics,
  AdSignalKind,
  AdSignalStat,
  AdvertiserAdProfile,
  CompetitiveAnalysis,
  CompetitorAd,
  CompetitorAdRanking,
  RankedCompetitorAd,
} from "./harness.schema";

const MIN_SHARED_ADS = 2;
const MAX_KEYWORDS = 15;
const MAX_PHRASES = 10;
const MAX_HOOKS = 6;
const MAX_TOP_SIGNALS = 8;
const ANALYTICS_METHOD = [
  "Every count is the number of selected competitor ads carrying the signal, in the ad's own language.",
  "Rank comes from adRanking: Meta-published EU reach first, then days running × live variants.",
  "Themes group ads by the lead agent's creative patterns, checked against the selected ad IDs.",
  "Signals show what competitors keep funding, not conversions, sales or money.",
] as const;

type AdIdsByLabel = Map<string, Set<string>>;

function collect(index: AdIdsByLabel, labels: Iterable<string>, adId: string) {
  for (const label of labels) {
    const ids = index.get(label) ?? new Set<string>();
    ids.add(adId);
    index.set(label, ids);
  }
}

function signalStat(
  kind: AdSignalKind,
  label: string,
  adIds: Iterable<string>,
  rankById: ReadonlyMap<string, RankedCompetitorAd>,
): AdSignalStat | null {
  const ranked = [...adIds].flatMap((id) => rankById.get(id) ?? []);
  if (!ranked.length) return null;
  const reaches = ranked.flatMap((ad) =>
    ad.signal.basis === "eu_reach" ? [ad.signal.euReach] : [],
  );
  const days = ranked.flatMap((ad) => ad.daysRunning ?? []);
  const ranks = ranked.map((ad) => ad.rank);
  return {
    kind,
    label,
    adIds: ranked.map((ad) => ad.adId),
    advertisers: [...new Set(ranked.map((ad) => ad.advertiser))],
    bestRank: Math.min(...ranks),
    averageRank:
      Math.round(
        (ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length) * 10,
      ) / 10,
    euReach: reaches.length
      ? reaches.reduce((sum, reach) => sum + reach, 0)
      : null,
    maxDaysRunning: days.length ? Math.max(...days) : null,
    maxVariants: Math.max(...ranked.map((ad) => ad.variantCount)),
  };
}

// Most widespread first; ties go to the signal carried by better-ranked ads.
function byReachOfSignal(a: AdSignalStat, b: AdSignalStat) {
  return b.adIds.length - a.adIds.length || a.averageRank - b.averageRank;
}

function signalStats(
  kind: AdSignalKind,
  index: AdIdsByLabel,
  rankById: ReadonlyMap<string, RankedCompetitorAd>,
  minAds = 1,
): AdSignalStat[] {
  return [...index]
    .filter(([, ids]) => ids.size >= minAds)
    .flatMap(([label, ids]) => signalStat(kind, label, ids, rankById) ?? [])
    .sort(byReachOfSignal);
}

function advertiserWords(ads: readonly CompetitorAd[]): Set<string> {
  return new Set(ads.flatMap((ad) => adWords(ad.advertiser)));
}

function advertiserProfiles(
  ads: readonly CompetitorAd[],
  rankById: ReadonlyMap<string, RankedCompetitorAd>,
  themes: readonly AdSignalStat[],
): AdvertiserAdProfile[] {
  return [...new Set(ads.map((ad) => ad.advertiser))]
    .map((advertiser) => {
      const own = ads.filter((ad) => ad.advertiser === advertiser);
      const ids = new Set(own.map((ad) => ad.id));
      return {
        advertiser,
        adCount: own.length,
        bestRank: Math.min(
          ...own.map((ad) => rankById.get(ad.id)?.rank ?? Infinity),
        ),
        formats: [...new Set(own.map(adFormat))],
        themes: themes
          .filter((theme) => theme.adIds.some((id) => ids.has(id)))
          .map((theme) => theme.label),
      };
    })
    .sort((a, b) => a.bestRank - b.bestRank);
}

/**
 * Turns the selected, ranked competitor ads into keyword, phrase, hook, format,
 * offer, CTA and theme analytics, each tied to the investment rank of its ads.
 * Only `themes` uses judgment: the analysis' creative patterns, already validated.
 */
export function buildCompetitorAdAnalytics(
  ads: readonly CompetitorAd[],
  ranking: CompetitorAdRanking,
  analysis?: Pick<CompetitiveAnalysis, "creativePatterns">,
): AdAnalytics {
  const rankById = new Map(ranking.ads.map((ad) => [ad.adId, ad]));
  const excluded = advertiserWords(ads);
  const indexes = {
    keyword: new Map(),
    phrase: new Map(),
    format: new Map(),
    offer: new Map(),
    cta: new Map(),
    theme: new Map(),
  } satisfies Record<AdSignalKind, AdIdsByLabel>;
  for (const ad of ads) {
    const words = adWords(ad.text);
    collect(
      indexes.keyword,
      words.filter((word) => isKeyword(word, excluded)),
      ad.id,
    );
    collect(indexes.phrase, adPhrases(words, excluded), ad.id);
    collect(indexes.format, [adFormat(ad)], ad.id);
    collect(indexes.offer, adOffers(ad.text), ad.id);
    collect(indexes.cta, adCtas(ad.text), ad.id);
  }
  for (const pattern of analysis?.creativePatterns ?? [])
    for (const id of pattern.adIds)
      collect(indexes.theme, [pattern.pattern], id);

  const keywords = signalStats(
    "keyword",
    indexes.keyword,
    rankById,
    MIN_SHARED_ADS,
  );
  const phrases = signalStats(
    "phrase",
    indexes.phrase,
    rankById,
    MIN_SHARED_ADS,
  );
  const formats = signalStats("format", indexes.format, rankById);
  const offers = signalStats("offer", indexes.offer, rankById);
  const ctas = signalStats("cta", indexes.cta, rankById);
  const themes = signalStats("theme", indexes.theme, rankById);
  const shared = [
    ...keywords,
    ...phrases,
    ...formats,
    ...offers,
    ...ctas,
    ...themes,
  ]
    .filter((signal) => signal.adIds.length >= MIN_SHARED_ADS)
    .sort((a, b) => a.averageRank - b.averageRank || byReachOfSignal(a, b));
  const seenHooks = new Set<string>();
  const hooks = ranking.ads.flatMap((rankedAd) => {
    const ad = ads.find(({ id }) => id === rankedAd.adId);
    const text = ad ? adHookLine(ad.text) : "";
    // Variants repeat the same copy; one hook line per creative is enough.
    if (!text || seenHooks.has(text.toLowerCase())) return [];
    seenHooks.add(text.toLowerCase());
    return [
      {
        adId: rankedAd.adId,
        advertiser: rankedAd.advertiser,
        rank: rankedAd.rank,
        text,
      },
    ];
  });

  return {
    source: "competitors",
    adCount: ads.length,
    keywords: keywords.slice(0, MAX_KEYWORDS),
    phrases: phrases.slice(0, MAX_PHRASES),
    hooks: hooks.slice(0, MAX_HOOKS),
    formats,
    offers,
    ctas,
    themes,
    advertisers: advertiserProfiles(ads, rankById, themes),
    topSignals: shared.slice(0, MAX_TOP_SIGNALS),
    method: ANALYTICS_METHOD,
  };
}
