"use client";

import { Check, ExternalLink } from "lucide-react";
import { referenceImageUrl } from "@/lib/angle-creative-brief";
import type { RankedCompetitorAd } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import { formatCompact, formatEuroRange } from "./research-format";

const VISIBLE_ADS = 6;

function AdSignals({ item }: { item: RankedCompetitorAd }): React.ReactNode {
  const { t, language } = useLanguage();
  const signals = [
    item.euReach !== null &&
      `${formatCompact(item.euReach, language)} ${t("reach")}`,
    item.daysRunning !== null &&
      `${item.daysRunning} ${t(item.daysRunning === 1 ? "day" : "days")}`,
    item.spendEur && `${formatEuroRange(item.spendEur, language)} ${t("est.")}`,
  ].filter(Boolean);
  if (!signals.length) return null;
  return (
    <p className="text-xs font-medium tabular-nums text-foreground">
      {signals.join(" · ")}
    </p>
  );
}

/** Picking ads as references for the creatives; absent while nothing can be generated. */
export interface ReferencePicking {
  readonly selectedIds: readonly string[];
  readonly canPickMore: boolean;
  readonly onToggle: (adId: string) => void;
}

function ReferenceToggle({
  adId,
  picking,
}: {
  adId: string;
  picking: ReferencePicking;
}): React.ReactNode {
  const { t } = useLanguage();
  const isSelected = picking.selectedIds.includes(adId);
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={!isSelected && !picking.canPickMore}
      onClick={() => picking.onToggle(adId)}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${
        isSelected
          ? "bg-foreground text-background"
          : "border border-border hover:bg-muted"
      }`}
    >
      {isSelected && <Check size={12} aria-hidden="true" />}
      {t(isSelected ? "Reference selected" : "Use as reference")}
    </button>
  );
}

/** Competitor ads in ranking order, with the delivery signals behind the ranking. */
export default function CompetitorAdsSection({
  ads,
  isActive,
  picking,
}: {
  ads: readonly RankedCompetitorAd[];
  isActive: boolean;
  picking?: ReferencePicking;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!ads.length)
    return isActive ? (
      <p role="status" className="text-sm text-muted-foreground">
        {t("Competitor creatives will appear here as the agents collect them.")}
      </p>
    ) : null;
  return (
    <section aria-label={t("Competitor creatives")} className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">
          {t("Competitor creatives")}{" "}
          <span className="font-normal text-muted-foreground">
            ({ads.length})
          </span>
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("Ranked by reach and run time")}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ads.slice(0, VISIBLE_ADS).map((item) => (
          <article
            key={item.ad.id}
            className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-background"
          >
            <div className="relative aspect-square bg-muted">
              {item.ad.media[0] && (
                <img
                  src={item.ad.media[0]}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              )}
              {item.rank !== null && (
                <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-semibold shadow-sm">
                  #{item.rank}
                </span>
              )}
              {item.ad.format && (
                <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground shadow-sm">
                  {item.ad.format}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-sm font-semibold">
                  {item.ad.advertiser}
                </h3>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {item.ad.active === true
                    ? t("Active")
                    : item.ad.active === false
                      ? t("Inactive")
                      : t("Status unknown")}
                </span>
              </div>
              <AdSignals item={item} />
              {item.ad.text && (
                <p className="line-clamp-3 whitespace-pre-line text-xs leading-5 text-muted-foreground">
                  {item.ad.text}
                </p>
              )}
              <a
                href={item.ad.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex items-center gap-1 text-xs underline underline-offset-2"
              >
                {t("View in Meta Ad Library")}
                <ExternalLink size={11} aria-hidden="true" />
              </a>
              {picking && referenceImageUrl(item.ad) && (
                <ReferenceToggle adId={item.ad.id} picking={picking} />
              )}
            </div>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "Active or long-running ads are visible examples; their presence does not prove performance.",
        )}
      </p>
    </section>
  );
}
