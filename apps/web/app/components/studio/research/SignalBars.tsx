"use client";

import type { AdSignalStat } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import { signalLabel } from "./research-format";

interface SignalBarsProps {
  readonly title: string;
  readonly signals: readonly AdSignalStat[];
  /** Selected ads in the run; each bar is the share of them carrying the signal. */
  readonly adCount: number;
}

/** Horizontal bar chart of how many selected ads share each signal, with its best rank. */
export default function SignalBars({
  title,
  signals,
  adCount,
}: SignalBarsProps): React.ReactNode {
  const { t } = useLanguage();
  if (!signals.length || !adCount) return null;
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(title)}
      </h3>
      <ul className="m-0 mt-3 list-none space-y-2.5 p-0">
        {signals.map((signal) => (
          <li key={signal.label}>
            <div className="flex justify-between gap-3 text-xs">
              <span className="min-w-0 truncate">{signalLabel(signal, t)}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {signal.adIds.length}/{adCount} · {t("best")} #{signal.bestRank}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground/70"
                style={{ width: `${(signal.adIds.length / adCount) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
