"use client";

import { useLanguage } from "../providers/language-context";
import { formatMoney } from "../studio/performance/format-metrics";
import CampaignFigures from "./CampaignFigures";
import TrendLines from "./TrendLines";
import { buildTrendPaths } from "./trend-paths";
import { useCampaignTrend } from "./use-campaign-trend";

const WIDTH = 160;
const HEIGHT = 24;

/** A campaign's spend, ROAS and purchases, with revenue and spend as two plain lines beside them. */
export default function CampaignPerformance({
  brandId,
  campaignId,
}: {
  brandId: string;
  campaignId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const { points, currency, totals, isLoading } = useCampaignTrend(
    brandId,
    campaignId,
  );

  if (isLoading) return <span aria-hidden className="block h-6" />;
  if (!buildTrendPaths(points, WIDTH, HEIGHT))
    return (
      <span className="text-sm text-muted-foreground">
        {t("No results yet")}
      </span>
    );

  const revenue = points.reduce((sum, point) => sum + point.revenue, 0);
  const spend = points.reduce((sum, point) => sum + point.spend, 0);
  const label = `${t("Revenue")} ${formatMoney(revenue, currency)}, ${t("spend")} ${formatMoney(spend, currency)}`;

  return (
    <span className="flex items-center gap-5">
      {totals && <CampaignFigures totals={totals} currency={currency} />}
      <TrendLines
        points={points}
        width={WIDTH}
        height={HEIGHT}
        label={label}
        className="hidden h-6 w-28 lg:block"
      />
    </span>
  );
}
