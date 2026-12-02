"use client";

import Link from "next/link";
import { useLanguage } from "../providers/language-context";
import CampaignTrend from "./CampaignTrend";
import { formatMarkets } from "./format-markets";
import type { HomeCampaignRow as HomeCampaignRowModel } from "./home-campaigns.types";

export const HOME_ROW_COLUMNS =
  "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_7rem]";

/** One value on one line. Small screens show it wrapped under its label, since the column headers are hidden there. */
function Cell({
  label,
  text,
  isEmpty = false,
  children,
}: {
  label: string;
  text?: string;
  isEmpty?: boolean;
  children?: React.ReactNode;
}): React.ReactNode {
  return (
    <div className="min-w-0 text-sm">
      <span className="text-xs text-muted-foreground lg:sr-only">{label}</span>
      {children ?? (
        <p
          title={text}
          className={`m-0 break-words lg:truncate ${isEmpty ? "text-muted-foreground" : "text-foreground"}`}
        >
          {text}
        </p>
      )}
    </div>
  );
}

/** One campaign on one line: name / goal, target market, product, and its results as a plain trend. */
export default function HomeCampaignRow({
  brandId,
  row,
}: {
  brandId: string;
  row: HomeCampaignRowModel;
}): React.ReactNode {
  const { t } = useLanguage();
  const goal = row.goalLabel ? t(row.goalLabel) : t("No goal yet");
  const markets = formatMarkets(row.markets).join(", ");
  const products = row.productNames.join(", ");

  return (
    <Link
      href={`/workspace/campaigns/${row.id}`}
      className={`grid grid-cols-1 items-center gap-2 border-t border-border px-1 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring lg:gap-5 ${HOME_ROW_COLUMNS}`}
    >
      <Cell label={t("Campaign")}>
        <p
          title={`${row.title} / ${goal}`}
          className="m-0 break-words text-sm lg:truncate"
        >
          <span className="font-semibold text-foreground">{row.title}</span>
          <span className="text-muted-foreground">{` / ${goal}`}</span>
        </p>
      </Cell>
      <Cell
        label={t("Market")}
        text={markets || t("Not set")}
        isEmpty={!markets}
      />
      <Cell
        label={t("Product")}
        text={products || t("No product yet")}
        isEmpty={!products}
      />
      <Cell label={t("Results")}>
        <CampaignTrend brandId={brandId} campaignId={row.id} />
      </Cell>
    </Link>
  );
}
