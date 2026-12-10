"use client";

import type { PerformanceMetrics } from "@/lib/api/meta";
import { useLanguage } from "../providers/language-context";
import { SUMMARY_METRICS } from "./performance-summary-metrics";
import { TREND_DAYS } from "./use-campaign-trend";

/** The figures a brand scans on a campaign line, in reading order. */
const FIGURE_IDS = ["spend", "roas", "purchases"] as const;

/** A campaign's spend, ROAS and purchases over the report window, as small labelled figures. */
export default function CampaignFigures({
  totals,
  currency,
}: {
  totals: PerformanceMetrics;
  currency: string | null;
}): React.ReactNode {
  const { t } = useLanguage();
  const figures = SUMMARY_METRICS.filter(({ id }) =>
    (FIGURE_IDS as readonly string[]).includes(id),
  );
  return (
    <dl
      title={t("Last {days} days").replace("{days}", String(TREND_DAYS))}
      className="m-0 flex items-start gap-5 text-right tabular-nums"
    >
      {figures.map((figure) => (
        <div key={figure.id} className="flex flex-col">
          <dt className="text-xs text-muted-foreground">{t(figure.label)}</dt>
          <dd className="m-0 text-sm font-semibold text-foreground">
            {figure.read(totals, currency) ?? "–"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
