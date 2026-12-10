"use client";

import type { PerformanceScope } from "@/lib/api/meta";
import { useLanguage } from "../providers/language-context";
import { useCreativePerformance } from "../studio/performance";
import TrendLines from "./TrendLines";
import { SUMMARY_METRICS } from "./performance-summary-metrics";
import { toTrendPoints } from "./trend-paths";

const NO_VALUE = "–";
const CHART_WIDTH = 320;
const CHART_HEIGHT = 40;

/** Plain-text results for a brand, campaign or creative: key figures in a row and a revenue/spend trend. No card, no background; nothing until there is spend. */
export default function PerformanceSummary({
  brandId,
  scope,
  days,
  title,
}: {
  brandId: string;
  scope: PerformanceScope;
  days: number;
  /** What the figures cover, such as "All campaigns". */
  title: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const { report, isLoading } = useCreativePerformance(brandId, scope, days);
  const totals = report?.totals;
  const hasResults = Boolean(totals && totals.spend > 0);
  const currency = report?.currency ?? null;
  const points = report ? toTrendPoints(report.daily) : [];
  // A row of dashes before Meta reports any spend is noise, not information.
  if (isLoading || !hasResults) return null;

  return (
    <section aria-label={t(title)} className="flex flex-col gap-3">
      <p className="m-0 text-xs text-muted-foreground">
        {t(title)}, {t("last")} {days} {t("days")}
      </p>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <dl className="m-0 flex flex-wrap gap-x-8 gap-y-3">
          {SUMMARY_METRICS.map((metric) => {
            const value = totals ? metric.read(totals, currency) : null;
            return (
              <div key={metric.id} className="flex flex-col">
                <dt className="text-xs text-muted-foreground">
                  {t(metric.label)}
                </dt>
                <dd
                  className={`m-0 text-lg font-semibold tabular-nums ${value ? "text-foreground" : "text-muted-foreground"}`}
                >
                  {value ?? NO_VALUE}
                </dd>
              </div>
            );
          })}
        </dl>
        <TrendLines
          points={points}
          width={CHART_WIDTH}
          height={CHART_HEIGHT}
          label={t("Revenue and spend per day")}
          className="h-10 min-w-40 flex-1"
        />
      </div>
    </section>
  );
}
