import type { PerformanceMetrics } from "@/lib/api/meta";
import {
  costPerPurchase,
  formatMoney,
  formatRoas,
  roas,
} from "../studio/performance/format-metrics";

/** One figure in the performance summary: its label and how to read it from the totals. */
export interface SummaryMetric {
  readonly id: string;
  readonly label: string;
  /** The formatted value, or null when the totals cannot give one yet. */
  readonly read: (
    totals: PerformanceMetrics,
    currency: string | null,
  ) => string | null;
}

/** The figures an operator scans first, in reading order. */
export const SUMMARY_METRICS: readonly SummaryMetric[] = [
  {
    id: "revenue",
    label: "Revenue",
    read: (totals, currency) => formatMoney(totals.purchaseValue, currency),
  },
  {
    id: "spend",
    label: "Spend",
    read: (totals, currency) => formatMoney(totals.spend, currency),
  },
  {
    id: "roas",
    label: "ROAS",
    read: (totals) => {
      const value = roas(totals);
      return value === null ? null : formatRoas(value);
    },
  },
  {
    id: "purchases",
    label: "Purchases",
    read: (totals) => new Intl.NumberFormat().format(totals.purchases),
  },
  {
    id: "cost-per-purchase",
    label: "Cost / purchase",
    read: (totals, currency) => {
      const value = costPerPurchase(totals);
      return value === null ? null : formatMoney(value, currency);
    },
  },
];
