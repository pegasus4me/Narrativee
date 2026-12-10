import type {
  AngleSignal,
  CreativeAngle,
  CreativeRun,
} from "@/lib/api/harness";

/** One thing an angle rests on, as its card lists it. */
export type AngleEvidence =
  | {
      readonly kind: "customer";
      readonly topic: string;
      readonly quote: string;
      readonly url: string | null;
    }
  | { readonly kind: "trend"; readonly search: string; readonly growth: string }
  | {
      readonly kind: "competitor";
      readonly advertiser: string;
      readonly url: string;
    };

/** A customer or buyer quote, or a rising search, as an evidence line; a buyer quote names where it was said. */
export function signalEvidence(signal: AngleSignal): AngleEvidence {
  return signal.kind !== "trend"
    ? {
        kind: "customer",
        topic: signal.label,
        quote: signal.detail,
        url: signal.url,
      }
    : { kind: "trend", search: signal.label, growth: signal.detail };
}

/**
 * What the angle rests on: its customers' words and rising searches first, then the
 * competitor ads it cites, one line per advertiser.
 */
export function angleEvidence(
  angle: CreativeAngle,
  competitorAds: CreativeRun["competitorAds"],
): AngleEvidence[] {
  const signals = (angle.signals ?? []).map(signalEvidence);
  const adBySource = new Map(
    (competitorAds ?? []).map((ad) => [ad.sourceUrl, ad]),
  );
  const advertisers = new Map<string, string>();
  for (const url of angle.sourceUrls) {
    const ad = adBySource.get(url);
    if (ad && !advertisers.has(ad.advertiser))
      advertisers.set(ad.advertiser, url);
  }
  return [
    ...signals,
    ...[...advertisers].map(([advertiser, url]) => ({
      kind: "competitor" as const,
      advertiser,
      url,
    })),
  ];
}
