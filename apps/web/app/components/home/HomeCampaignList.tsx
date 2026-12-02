"use client";

import { useLanguage } from "../providers/language-context";
import HomeCampaignRow, { HOME_ROW_COLUMNS } from "./HomeCampaignRow";
import { TREND_DAYS } from "./use-campaign-trend";
import { useHomeCampaigns } from "./use-home-campaigns";

/** The brand's campaigns as plain lines: name and goal, market, product, and a results trend. */
export default function HomeCampaignList({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const { rows, isLoading, error } = useHomeCampaigns(brandId);

  if (isLoading)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t("Loading campaigns…")}
      </p>
    );
  if (error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    );
  if (!rows.length)
    return (
      <p className="max-w-xl text-sm text-muted-foreground">
        {t("No campaigns yet. Start your first one from the bar above.")}
      </p>
    );

  return (
    <section aria-label={t("Campaigns")} className="flex flex-col">
      <div
        aria-hidden
        className={`hidden gap-5 px-1 pb-2 text-xs text-muted-foreground lg:grid ${HOME_ROW_COLUMNS}`}
      >
        <span>{t("Campaign / goal")}</span>
        <span>{t("Market")}</span>
        <span>{t("Product")}</span>
        <span>
          {TREND_DAYS} {t("days")}
        </span>
      </div>
      {rows.map((row) => (
        <HomeCampaignRow key={row.id} brandId={brandId} row={row} />
      ))}
      <p className="m-0 border-t border-border px-1 pt-3 text-xs text-muted-foreground">
        {t("Results: solid line is revenue, dashed line is spend.")}
      </p>
    </section>
  );
}
