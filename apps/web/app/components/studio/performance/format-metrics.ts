import type { PerformanceMetrics } from "@/lib/api/meta";

/** Below this spend a creative's ROAS is noise, so it can't be called the winner. */
export const MIN_SPEND_FOR_WINNER = 50;

/** Formats an amount in the ad account's currency (falls back to a plain number). */
export function formatMoney(value: number, currency: string | null): string {
  return currency
    ? new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        // Cents only matter on small amounts; axis ticks and big totals read better whole.
        maximumFractionDigits: Number.isInteger(value) || value >= 100 ? 0 : 2,
        minimumFractionDigits: Number.isInteger(value) || value >= 100 ? 0 : 2,
      }).format(value)
    : new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(
        value,
      );
}

/** Revenue per unit of spend, or null when nothing was spent. */
export function roas(metrics: PerformanceMetrics): number | null {
  return metrics.spend > 0 ? metrics.purchaseValue / metrics.spend : null;
}

/** Spend per purchase, or null when there was no purchase. */
export function costPerPurchase(metrics: PerformanceMetrics): number | null {
  return metrics.purchases > 0 ? metrics.spend / metrics.purchases : null;
}

/** "2.4×" style ROAS, or an en dash when undefined. */
export function formatRoas(value: number | null): string {
  return value === null ? "–" : `${value.toFixed(value >= 10 ? 0 : 1)}×`;
}

/** Short day label such as "Oct 20". */
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
