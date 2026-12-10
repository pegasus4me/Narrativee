"use client";

import Link from "next/link";
import type { AccountHistory, HistoryAd } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import { formatMoney, formatRoas } from "../studio/performance/format-metrics";

const NAMES_SHOWN = 3;

const names = (ads: readonly HistoryAd[]): string =>
  ads
    .slice(0, NAMES_SHOWN)
    .map(({ name }) => `“${name}”`)
    .join(", ");

/** What the strategist read in the brand's own Meta account, or how to let it. */
export default function AccountRead({
  history,
}: {
  history: AccountHistory | null;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!history)
    return (
      <p className="m-0 text-xs text-muted-foreground">
        {t("No Meta ad account read.")}{" "}
        <Link href="/workspace/integrations" className="underline">
          {t("Connect it")}
        </Link>{" "}
        {t("so the next round builds on your own results.")}
      </p>
    );
  const average =
    history.judgedBy === "roas"
      ? `ROAS ${formatRoas(history.roas)}`
      : t("no purchases tracked, judged on clicks");
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p className="m-0">
        {t(
          "Your Meta ads, last 12 months: {ads} ads · {spend} spent · {average}",
        )
          .replace("{ads}", history.ads.toLocaleString())
          .replace("{spend}", formatMoney(history.spend, history.currency))
          .replace("{average}", average)}
      </p>
      {history.winners.length > 0 && (
        <p className="m-0">
          {t("Building on")}: {names(history.winners)}
        </p>
      )}
      {history.losers.length > 0 && (
        <p className="m-0">
          {t("Not repeating")}: {names(history.losers)}
        </p>
      )}
    </div>
  );
}
