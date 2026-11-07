"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { PerformanceScope } from "@/lib/api/meta";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import { useLanguage } from "../../providers/language-context";
import MetaPerformanceStatus from "../MetaPerformanceStatus";
import CreativePerformanceTable from "./CreativePerformanceTable";
import PerformanceTrendChart from "./PerformanceTrendChart";
import {
  costPerPurchase,
  formatMoney,
  formatRoas,
  roas,
} from "./format-metrics";
import { useCreativePerformance } from "./use-creative-performance";

const RANGES = [7, 30, 90] as const;
const DEFAULT_RANGE = 30;

/** Meta results for a creative file or a whole campaign: headline numbers, daily trend, per-creative ranking. */
export default function CreativePerformancePanel({
  brandId,
  scope,
  creatives,
  isDemo = false,
}: {
  brandId: string;
  scope: PerformanceScope;
  creatives: readonly StudioCreativeSummary[];
  /** Show mock results instead of Meta data, for screen recordings. */
  isDemo?: boolean;
}) {
  const { t } = useLanguage();
  const [days, setDays] = useState<number>(DEFAULT_RANGE);
  const { report, isLoading, error, isSyncing, sync } = useCreativePerformance(
    brandId,
    scope,
    days,
    creatives,
    isDemo,
  );
  const totals = report?.totals;
  const currency = report?.currency ?? null;
  const unlinked = creatives.length - (report?.creatives.length ?? 0);
  const cost = totals ? costPerPurchase(totals) : null;
  const stats = totals
    ? [
        { label: "Spend", value: formatMoney(totals.spend, currency) },
        {
          label: "Revenue",
          value: formatMoney(totals.purchaseValue, currency),
        },
        { label: "ROAS", value: formatRoas(roas(totals)) },
        { label: "Purchases", value: String(totals.purchases) },
        {
          label: "Cost / purchase",
          value: cost === null ? "–" : formatMoney(cost, currency),
        },
      ]
    : [];

  return (
    <section
      aria-labelledby="creative-performance-heading"
      className="space-y-5 rounded-xl border border-border bg-background p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <h2
              id="creative-performance-heading"
              className="text-sm font-semibold"
            >
              {t(
                scope.kind === "campaign"
                  ? "Campaign performance"
                  : "Performance",
              )}
            </h2>
            <MetaPerformanceStatus key={brandId} brandId={brandId} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("Meta Ads results, attributed with your ad account's settings.")}{" "}
            {t("Results sync from Meta every day.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t("Date range")}
            className="inline-flex rounded-lg border border-border p-0.5"
          >
            {RANGES.map((range) => (
              <button
                key={range}
                type="button"
                aria-pressed={days === range}
                onClick={() => setDays(range)}
                className="rounded-md px-2.5 py-1 text-xs text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {range}
                {t("d")}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void sync()}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw
              size={13}
              aria-hidden="true"
              className={isSyncing ? "animate-spin" : undefined}
            />
            {t(isSyncing ? "Syncing…" : "Sync now")}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {isLoading && !report ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("Loading results…")}
        </p>
      ) : report &&
        report.creatives.length === 0 &&
        report.totals.spend === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            {t("No Meta ad uses these creatives yet.")}
          </p>
          <p className="mt-1">
            {t(
              "Download a creative and upload it to Ads Manager without renaming it: the nrv code in its file name links the ad here after the next sync.",
            )}
          </p>
        </div>
      ) : (
        report && (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-xs text-muted-foreground">
                    {t(stat.label)}
                  </dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
            <PerformanceTrendChart daily={report.daily} currency={currency} />
            <CreativePerformanceTable
              rows={report.creatives}
              creatives={creatives}
              currency={currency}
            />
            {unlinked > 0 && (
              <p className="text-xs text-muted-foreground">
                {unlinked} {t("creatives are not linked to a Meta ad yet.")}
              </p>
            )}
          </>
        )
      )}
    </section>
  );
}
