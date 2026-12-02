"use client";

import { useLanguage } from "../providers/language-context";
import { formatMoney } from "../studio/performance/format-metrics";
import { buildTrendPaths } from "./trend-paths";
import { useCampaignTrend } from "./use-campaign-trend";

const WIDTH = 160;
const HEIGHT = 24;

/** Revenue and spend as two plain lines on one axis: no background, no card. */
export default function CampaignTrend({
  brandId,
  campaignId,
}: {
  brandId: string;
  campaignId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const { points, currency, isLoading } = useCampaignTrend(brandId, campaignId);
  const paths = buildTrendPaths(points, WIDTH, HEIGHT);

  if (isLoading) return <span aria-hidden className="block h-6" />;
  if (!paths)
    return (
      <span className="text-sm text-muted-foreground">
        {t("No results yet")}
      </span>
    );

  const revenue = points.reduce((sum, point) => sum + point.revenue, 0);
  const spend = points.reduce((sum, point) => sum + point.spend, 0);
  const label = `${t("Revenue")} ${formatMoney(revenue, currency)}, ${t("spend")} ${formatMoney(spend, currency)}`;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-6 w-full max-w-28 overflow-visible"
      preserveAspectRatio="none"
      fill="none"
    >
      <polyline
        points={paths.spend}
        className="stroke-muted-foreground"
        strokeWidth={1.5}
        strokeDasharray="3 3"
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={paths.revenue}
        className="stroke-foreground"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
