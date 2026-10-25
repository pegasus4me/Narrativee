"use client";

import type { AdAnalytics, AdSignalStat } from "@/lib/api/harness";
import {
  type AppLanguage,
  useLanguage,
} from "../../providers/language-context";
import { formatCompact, signalLabel } from "./research-format";
import SignalBars from "./SignalBars";

const CARD = "rounded-xl border border-border bg-background p-4";
const CARD_TITLE =
  "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

function signalEvidence(
  signal: AdSignalStat,
  t: (text: string) => string,
  language: AppLanguage,
) {
  return [
    `${signal.adIds.length} ${t(signal.adIds.length === 1 ? "ad" : "ads")}`,
    `${t("avg. rank")} #${signal.averageRank}`,
    signal.euReach !== null &&
      `${formatCompact(signal.euReach, language)} ${t("reach")}`,
    signal.maxDaysRunning !== null && `${signal.maxDaysRunning} ${t("days")}`,
    signal.maxVariants > 1 && `${signal.maxVariants} ${t("variants")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function TopSignals({
  signals,
}: {
  signals: readonly AdSignalStat[];
}): React.ReactNode {
  const { t, language } = useLanguage();
  if (!signals.length) return null;
  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>{t("Signals on the most backed ads")}</h3>
      <ol className="m-0 mt-3 list-none space-y-2.5 p-0">
        {signals.map((signal) => (
          <li key={`${signal.kind}:${signal.label}`} className="text-sm">
            <span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {t(signal.kind)}
            </span>
            {signalLabel(signal, t)}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {signalEvidence(signal, t, language)}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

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

function Advertisers({
  advertisers,
}: {
  advertisers: AdAnalytics["advertisers"];
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>{t("By advertiser")}</h3>
      <ul className="m-0 mt-3 list-none space-y-2.5 p-0">
        {advertisers.map((advertiser) => (
          <li key={advertiser.advertiser} className="text-sm">
            <span className="font-medium">{advertiser.advertiser}</span>
            <span className="text-xs text-muted-foreground">
              {" "}
              · {advertiser.adCount}{" "}
              {t(advertiser.adCount === 1 ? "ad" : "ads")} · {t("best")} #
              {advertiser.bestRank} ·{" "}
              {advertiser.formats.map((format) => t(format)).join(", ")}
            </span>
            {!!advertiser.themes.length && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {advertiser.themes.join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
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
        <TopSignals signals={analytics.topSignals} />
        <Hooks hooks={analytics.hooks} />
        <SignalBars
          title="Recurring keywords"
          signals={analytics.keywords}
          adCount={adCount}
        />
        <SignalBars
          title="Recurring phrases"
          signals={analytics.phrases}
          adCount={adCount}
        />
        <SignalBars
          title="Format mix"
          signals={analytics.formats}
          adCount={adCount}
        />
        <SignalBars
          title="Offers"
          signals={analytics.offers}
          adCount={adCount}
        />
        <SignalBars
          title="Calls to action"
          signals={analytics.ctas}
          adCount={adCount}
        />
        <SignalBars
          title="Themes"
          signals={analytics.themes}
          adCount={adCount}
        />
        <Advertisers advertisers={analytics.advertisers} />
      </div>
    </section>
  );
}
