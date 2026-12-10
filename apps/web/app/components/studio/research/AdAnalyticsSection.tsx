"use client";

import type { AdAnalytics, AdSignalStat } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import ColumnChart from "./ColumnChart";
import DonutChart, { type DonutSlice } from "./DonutChart";
import { signalLabel } from "./research-format";

const CARD = "rounded-xl border border-border bg-background p-4";
const CARD_TITLE =
  "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

function Hooks({ hooks }: { hooks: AdAnalytics["hooks"] }): React.ReactNode {
  const { t } = useLanguage();
  if (!hooks.length) return null;
  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>{t("Opening lines of the top-ranked ads")}</h3>
      <ul className="m-0 mt-3 list-none space-y-2 p-0">
        {hooks.map((hook) => (
          <li key={hook.adId} className="text-sm">
            <span className="mr-2 tabular-nums text-muted-foreground">
              #{hook.rank}
            </span>
            “{hook.text}”
            <span className="text-xs text-muted-foreground">
              {" "}
              — {hook.advertiser}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Formats split the ads only when each ad has one; otherwise the counts overlap and need columns. */
function FormatMix({
  formats,
  adCount,
}: {
  formats: readonly AdSignalStat[];
  adCount: number;
}): React.ReactNode {
  const { t } = useLanguage();
  const covered = formats.reduce((sum, format) => sum + format.adIds.length, 0);
  if (covered > adCount)
    return <ColumnChart title="Format mix" signals={formats} adCount={adCount} />;
  const slices = formats.map(
    (format): DonutSlice => ({
      label: signalLabel(format, t),
      count: format.adIds.length,
      detail: `${t("best")} #${format.bestRank}`,
    }),
  );
  return <DonutChart title="Format mix" slices={slices} total={adCount} />;
}

function Advertisers({
  advertisers,
  adCount,
}: {
  advertisers: AdAnalytics["advertisers"];
  adCount: number;
}): React.ReactNode {
  const { t } = useLanguage();
  const slices = advertisers.map(
    (advertiser): DonutSlice => ({
      label: advertiser.advertiser,
      count: advertiser.adCount,
      detail: `${t("best")} #${advertiser.bestRank} · ${advertiser.formats
        .map((format) => t(format))
        .join(", ")}`,
      note: advertiser.themes.join(" · ") || undefined,
    }),
  );
  return <DonutChart title="By advertiser" slices={slices} total={adCount} />;
}

/** What recurs in the competitor ads and how it lines up with the ads competitors fund most. */
export default function AdAnalyticsSection({
  analytics,
}: {
  analytics: AdAnalytics;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!analytics.adCount) return null;
  const { adCount } = analytics;
  return (
    <section aria-labelledby="research-ad-analytics" className="space-y-4">
      <div>
        <h2 id="research-ad-analytics" className="text-base font-semibold">
          {t("What competitors keep funding")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {t(
            "Counts across the selected competitor ads, tied to reach, run time and variants. Not conversions or spend.",
          )}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Advertisers advertisers={analytics.advertisers} adCount={adCount} />
        <FormatMix formats={analytics.formats} adCount={adCount} />
        <ColumnChart
          title="Signals on the most backed ads"
          signals={analytics.topSignals}
          adCount={adCount}
        />
        <Hooks hooks={analytics.hooks} />
        <ColumnChart
          title="Recurring keywords"
          signals={analytics.keywords}
          adCount={adCount}
        />
        <ColumnChart
          title="Recurring phrases"
          signals={analytics.phrases}
          adCount={adCount}
        />
        <ColumnChart
          title="Themes"
          signals={analytics.themes}
          adCount={adCount}
        />
        <ColumnChart
          title="Offers"
          signals={analytics.offers}
          adCount={adCount}
        />
        <ColumnChart
          title="Calls to action"
          signals={analytics.ctas}
          adCount={adCount}
        />
      </div>
    </section>
  );
}
