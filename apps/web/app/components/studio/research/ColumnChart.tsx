"use client";

import type { AdSignalStat } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import { COLUMN_FILL } from "./chart-colors";
import { signalLabel } from "./research-format";

/** Above this many columns, labels are too narrow to wrap and are slanted instead. */
const MAX_UPRIGHT_COLUMNS = 6;

interface ColumnChartProps {
  readonly title: string;
  readonly signals: readonly AdSignalStat[];
  /** Selected ads in the run; the y-axis runs from 0 to this count. */
  readonly adCount: number;
}

/** Column chart of how many selected ads carry each signal, on a shared 0–adCount axis. */
export default function ColumnChart({
  title,
  signals,
  adCount,
}: ColumnChartProps): React.ReactNode {
  const { t } = useLanguage();
  if (!signals.length || !adCount) return null;
  const isSlanted = signals.length > MAX_UPRIGHT_COLUMNS;
  const ticks = [adCount, Math.round(adCount / 2), 0];
  const describe = (signal: AdSignalStat) =>
    `${signal.adIds.length}/${adCount} · ${t("best")} #${signal.bestRank}`;
  return (
    <figure className="m-0 rounded-xl border border-border bg-background p-4">
      <figcaption className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(title)}
      </figcaption>
      {/* top margin leaves room for the value above a full-height column */}
      <div aria-hidden className="mt-6 flex gap-2">
        <div className="flex h-36 flex-col justify-between text-right text-[10px] tabular-nums text-muted-foreground">
          {ticks.map((tick) => (
            <span key={tick} className="-my-1.5 leading-3">
              {tick}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-36 items-end gap-1 border-b border-border">
            {ticks.slice(0, -1).map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-dashed border-border"
                style={{ bottom: `${(tick / adCount) * 100}%` }}
              />
            ))}
            {signals.map((signal) => (
              <div
                key={signal.label}
                title={`${signalLabel(signal, t)} — ${describe(signal)}`}
                className="group flex h-full flex-1 items-end justify-center"
              >
                <div
                  className={`relative w-full max-w-10 rounded-t ${COLUMN_FILL}`}
                  style={{ height: `${(signal.adIds.length / adCount) * 100}%` }}
                >
                  <span className="absolute inset-x-0 -top-4 text-center text-[10px] tabular-nums text-muted-foreground">
                    {signal.adIds.length}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className={`flex gap-1 ${isSlanted ? "h-20" : ""}`}>
            {signals.map((signal) => (
              <div key={signal.label} className="relative min-w-0 flex-1 pt-1">
                {isSlanted ? (
                  <span className="absolute right-1/2 top-1 max-w-28 origin-top-right -rotate-45 truncate whitespace-nowrap text-[11px]">
                    {signalLabel(signal, t)}
                  </span>
                ) : (
                  <span className="line-clamp-3 break-words text-center text-[11px] leading-tight">
                    {signalLabel(signal, t)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ul className="sr-only">
        {signals.map((signal) => (
          <li key={signal.label}>
            {signalLabel(signal, t)}: {describe(signal)}
          </li>
        ))}
      </ul>
    </figure>
  );
}
