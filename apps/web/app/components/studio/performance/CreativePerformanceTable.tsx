"use client";

import type { CreativePerformance } from "@/lib/api/meta";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import { projectImageUrl } from "@/lib/api/studio-canvas";
import { useLanguage } from "../../providers/language-context";
import {
  costPerPurchase,
  formatMoney,
  formatRoas,
  MIN_SPEND_FOR_WINNER,
  roas,
} from "./format-metrics";

function winnerId(rows: readonly CreativePerformance[]): string | null {
  let best: { id: string; value: number } | null = null;
  for (const row of rows) {
    const value = roas(row.metrics);
    if (
      row.shared ||
      row.metrics.spend < MIN_SPEND_FOR_WINNER ||
      value === null
    )
      continue;
    if (!best || value > best.value) best = { id: row.assetId, value };
  }
  return best?.id ?? null;
}

/** Ranks linked creatives by revenue, flagging the best ROAS and ads whose numbers are shared. */
export default function CreativePerformanceTable({
  rows,
  creatives,
  currency,
}: {
  rows: readonly CreativePerformance[];
  creatives: readonly StudioCreativeSummary[];
  currency: string | null;
}) {
  const { t } = useLanguage();
  const byAsset = new Map(
    creatives.map((creative) => [creative.assetId, creative]),
  );
  const sorted = [...rows].sort(
    (a, b) => b.metrics.purchaseValue - a.metrics.purchaseValue,
  );
  const winner = winnerId(rows);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <caption className="sr-only">{t("Results per creative")}</caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">
              {t("Creative")}
            </th>
            {["Spend", "Revenue", "ROAS", "Purchases", "Cost / purchase"].map(
              (label) => (
                <th
                  key={label}
                  scope="col"
                  className="px-3 py-2 text-right font-medium"
                >
                  {t(label)}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const creative = byAsset.get(row.assetId);
            const cost = costPerPurchase(row.metrics);
            return (
              <tr
                key={row.assetId}
                className="border-b border-border last:border-0"
              >
                <th scope="row" className="py-2 pr-3 text-left font-normal">
                  <span className="flex items-center gap-3">
                    <img
                      src={projectImageUrl(row.projectId, row.assetId)}
                      alt=""
                      crossOrigin="use-credentials"
                      className="size-10 shrink-0 rounded-md bg-muted object-contain"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-foreground">
                        {creative?.name ?? t("Creative")}
                      </span>
                      <span className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                        {row.ads > 1 && (
                          <span>
                            {row.ads} {t("ads")}
                          </span>
                        )}
                        {row.assetId === winner && (
                          <span className="rounded bg-foreground px-1.5 text-background">
                            {t("Best ROAS")}
                          </span>
                        )}
                        {row.shared && (
                          <span
                            title={t(
                              "This ad uses several creatives and Meta did not split its results, so these are the whole ad's numbers.",
                            )}
                            className="rounded border border-border px-1.5"
                          >
                            {t("Shared ad")}
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="px-3 py-2 text-right tabular-nums">
                  {formatMoney(row.metrics.spend, currency)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {formatMoney(row.metrics.purchaseValue, currency)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {formatRoas(roas(row.metrics))}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {row.metrics.purchases}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {cost === null ? "–" : formatMoney(cost, currency)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
