import type { CreativePerformanceReport, PerformanceMetrics } from "@/lib/api/meta";

const DAY_MS = 86_400_000;
const DEMO_CURRENCY = "EUR";
const MAX_DEMO_CREATIVES = 4;
const CREATIVE_WEIGHTS = [0.42, 0.28, 0.18, 0.12];

const DEMO_CAMPAIGN_TITLE = /black friday sale/i;

/**
 * TEMPORARY, for screen recordings: the campaign titled "Black Friday sale"
 * shows mock results in development. Delete this file and its uses once the
 * recording is done.
 */
export function isDemoCampaign(title: string): boolean {
  return (
    process.env.NODE_ENV !== "production" && DEMO_CAMPAIGN_TITLE.test(title)
  );
}

function scale(metrics: PerformanceMetrics, weight: number): PerformanceMetrics {
  return {
    spend: Math.round(metrics.spend * weight * 100) / 100,
    purchases: Math.round(metrics.purchases * weight),
    purchaseValue: Math.round(metrics.purchaseValue * weight * 100) / 100,
  };
}

/** A stable, plausible report (growing spend, ROAS around 3) over the given creatives. */
export function mockPerformanceReport(
  days: number,
  creatives: readonly { assetId: string; projectId: string }[],
): CreativePerformanceReport {
  const today = Date.now();
  // Sine wobble instead of Math.random so screenshots look the same on every reload.
  const daily = Array.from({ length: days }, (_, index) => {
    const growth = 1 + index / days;
    const spend = Math.round((45 + 12 * Math.sin(index * 1.3)) * growth * 100) / 100;
    const roas = 2.6 + 0.6 * Math.sin(index * 0.7 + 1);
    const purchaseValue = Math.round(spend * roas * 100) / 100;
    return {
      date: new Date(today - (days - 1 - index) * DAY_MS).toISOString().slice(0, 10),
      spend,
      purchases: Math.max(1, Math.round(purchaseValue / 38)),
      purchaseValue,
    };
  });
  const totals = daily.reduce<PerformanceMetrics>(
    (sum, day) => ({
      spend: sum.spend + day.spend,
      purchases: sum.purchases + day.purchases,
      purchaseValue: sum.purchaseValue + day.purchaseValue,
    }),
    { spend: 0, purchases: 0, purchaseValue: 0 },
  );
  const shown = creatives.slice(0, MAX_DEMO_CREATIVES);
  const weightSum = CREATIVE_WEIGHTS.slice(0, shown.length).reduce((a, b) => a + b, 0);
  return {
    days,
    currency: DEMO_CURRENCY,
    totals,
    daily,
    creatives: shown.map((creative, index) => ({
      ...creative,
      ads: index === 0 ? 2 : 1,
      shared: false,
      // Skew each creative's ROAS so the table has a clear winner.
      metrics: scale(
        { ...totals, purchaseValue: totals.purchaseValue * (1.25 - index * 0.2) },
        (CREATIVE_WEIGHTS[index] ?? 0) / weightSum,
      ),
    })),
  };
}
