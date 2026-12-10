"use client";

import type { AngleVerdict, CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import { formatMoney, formatRoas } from "../studio/performance/format-metrics";

const VERDICT_LABELS: Readonly<Record<AngleVerdict, string>> = {
  winning: "Winning",
  flat: "On par",
  losing: "Losing",
  too_early: "Still spending",
  not_launched: "Not live",
  unjudged: "No average to compare",
};

/** Each bet's Meta results and verdict against the brand's own average. */
export default function ResultsOutput({
  run,
}: {
  run: CreativeRun;
}): React.ReactNode {
  const { t } = useLanguage();
  const results = new Map(
    (run.roundResults?.angles ?? []).map((result) => [result.angleId, result]),
  );
  const currency = run.roundResults?.currency ?? null;
  return (
    <ul className="m-0 list-none space-y-2 p-0">
      {(run.proposals?.angles ?? []).map((angle, index) => {
        const result = results.get(angle.id);
        const verdict = result?.verdict ?? "not_launched";
        return (
          <li key={angle.id} className="text-sm leading-6">
            <span className="text-muted-foreground">
              {t("Bet")} {index + 1} · {angle.title}
            </span>
            <span className="block">
              <span
                className={
                  verdict === "winning"
                    ? "font-semibold text-[#FF00C8]"
                    : "font-semibold text-foreground"
                }
              >
                {t(VERDICT_LABELS[verdict])}
              </span>
              {result && result.spend > 0 && (
                <span className="text-muted-foreground tabular-nums">
                  {" · "}
                  {t("{spend} spent · {sales} sales · ROAS {roas}")
                    .replace("{spend}", formatMoney(result.spend, currency))
                    .replace("{sales}", String(result.purchases))
                    .replace("{roas}", formatRoas(result.roas))}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
