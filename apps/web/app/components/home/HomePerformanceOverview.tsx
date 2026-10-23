"use client";

import Link from "next/link";
import { useLanguage } from "@/app/components/providers/language-context";
import {
  costPerPurchase,
  formatMoney,
  formatRoas,
  PerformanceTrendChart,
  roas,
  useCreativePerformance,
} from "@/app/components/studio/performance";
import type { CreativePerformanceReport } from "@/lib/api/meta";

const REPORT_DAYS = 30;
const DAY_MS = 86_400_000;
const BRAND_SCOPE = { kind: "brand" } as const;
const NO_VALUE = "–";

/** A flat zero series so the chart keeps its shape before any Meta data exists. */
function emptyDaily(days: number): CreativePerformanceReport["daily"] {
  const today = Date.now();
  return Array.from({ length: days }, (_, index) => ({
    date: new Date(today - (days - 1 - index) * DAY_MS)
      .toISOString()
      .slice(0, 10),
    spend: 0,
    purchases: 0,
    purchaseValue: 0,
  }));
}

/** Brand-wide Meta results across all campaigns; shown empty until there is spend. */
export default function HomePerformanceOverview({
  brandId,
}: {
  brandId: string;
}) {
  const { t } = useLanguage();
  const { report } = useCreativePerformance(brandId, BRAND_SCOPE, REPORT_DAYS);
  const totals = report?.totals;
  const hasData = Boolean(totals && totals.spend > 0);
  const currency = report?.currency ?? null;
  const cost = totals ? costPerPurchase(totals) : null;
  const stats = [
    {
      label: "Spend",
      value: hasData && totals ? formatMoney(totals.spend, currency) : NO_VALUE,
    },
    {
      label: "Revenue",
      value:
        hasData && totals
          ? formatMoney(totals.purchaseValue, currency)
          : NO_VALUE,
    },
    {
      label: "ROAS",
      value: hasData && totals ? formatRoas(roas(totals)) : NO_VALUE,
    },
    {
      label: "Cost / purchase",
      value: hasData && cost !== null ? formatMoney(cost, currency) : NO_VALUE,
    },
  ];

  return (
    <section
      aria-labelledby="home-performance-heading"
      className="space-y-4 rounded-xl border border-border bg-background p-5"
    >
      <h2 id="home-performance-heading" className="text-sm font-semibold">
        {t("All campaigns")}{" "}
        <span className="font-normal text-muted-foreground">
          · {t("Last 30 days")}
        </span>
      </h2>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-muted/50 p-3">
            <dt className="text-xs text-muted-foreground">{t(stat.label)}</dt>
            <dd
              className={`mt-1 text-lg font-semibold tabular-nums ${hasData ? "" : "text-muted-foreground"}`}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="relative">
        <div className={hasData ? "" : "pointer-events-none opacity-40"}>
          <PerformanceTrendChart
            daily={
              report?.daily.length ? report.daily : emptyDaily(REPORT_DAYS)
            }
            currency={currency}
          />
        </div>
        {!hasData && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium">
              {t("Your Meta results will show here")}
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {t(
                "Connect Meta Ads and run a campaign to see spend and revenue across all your campaigns.",
              )}
            </p>
            <Link
              href="/workspace/integrations"
              className="mt-3 inline-flex items-center rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background hover:opacity-90"
            >
              {t("Connect Meta")}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
