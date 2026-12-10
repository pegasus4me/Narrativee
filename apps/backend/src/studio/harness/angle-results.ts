import {
  LOSER_RATIO,
  MIN_SPEND_FLOOR,
  WINNER_RATIO,
} from "../../meta/account-history";
import type { PerformanceMetrics } from "../../meta/creative-report";
import type { AngleAds } from "./angle-ads.types";
import type { Proposals } from "./harness.schema";

/** How an angle's ad did against the brand's own average. */
export type AngleVerdict =
  | "not_launched"
  | "too_early"
  | "winning"
  | "flat"
  | "losing"
  /** It spent enough, but the account had no ROAS to compare with. */
  | "unjudged";

/** One angle's Meta results since its ad went live. */
export interface AngleResult {
  readonly angleId: string;
  readonly verdict: AngleVerdict;
  readonly spend: number;
  readonly purchases: number;
  readonly roas: number | null;
}

/** What the round is judged against: the account as it was when the round was researched. */
export interface ResultBaseline {
  readonly roas: number | null;
  readonly minSpendToJudge: number;
}

const round2 = (value: number) => Number(value.toFixed(2));

function verdictOf(
  spend: number,
  roas: number,
  baseline: ResultBaseline | null,
): AngleVerdict {
  if (spend <= 0) return "not_launched";
  if (spend < (baseline?.minSpendToJudge ?? MIN_SPEND_FLOOR))
    return "too_early";
  if (!baseline?.roas) return "unjudged";
  if (roas >= baseline.roas * WINNER_RATIO) return "winning";
  if (roas <= baseline.roas * LOSER_RATIO) return "losing";
  return "flat";
}

/**
 * Adds up each angle's creatives' Meta results and judges them against the account's own
 * average, after the same spend an account ad needs. Pure, so it is tested directly.
 */
export function judgeAngles(
  angleIds: readonly string[],
  angleAds: AngleAds,
  byAsset: ReadonlyMap<string, PerformanceMetrics>,
  baseline: ResultBaseline | null,
): AngleResult[] {
  return angleIds.map((angleId) => {
    const status = angleAds[angleId];
    const assetIds = status?.state === "done" ? (status.assetIds ?? []) : [];
    const total = { spend: 0, purchases: 0, purchaseValue: 0 };
    for (const assetId of assetIds) {
      const metrics = byAsset.get(assetId);
      if (!metrics) continue;
      total.spend += metrics.spend;
      total.purchases += metrics.purchases;
      total.purchaseValue += metrics.purchaseValue;
    }
    const roas = total.spend > 0 ? total.purchaseValue / total.spend : 0;
    return {
      angleId,
      verdict: verdictOf(total.spend, roas, baseline),
      spend: round2(total.spend),
      purchases: total.purchases,
      roas: total.spend > 0 ? round2(roas) : null,
    };
  });
}

/** One angle of an earlier round as the next round reads it: the idea, its hooks and what it returned. */
export interface PreviousAngle {
  readonly title: string;
  readonly family: string;
  /** The static ad format its ad used; null for angles from before formats were chosen. */
  readonly format: string | null;
  /** The doubt its ad removed (a missing-belief id); null for angles from before it was chosen. */
  readonly missingBelief: string | null;
  readonly hook: string;
  /** The hooks scored but not used, best first: what to try next on a winner. */
  readonly otherHooks: readonly string[];
  readonly hypothesis: string;
  readonly verdict: AngleVerdict;
  readonly spend: number;
  readonly purchases: number;
  readonly roas: number | null;
}

/** An earlier round of the same campaign, newest first. */
export interface PreviousRound {
  readonly title: string | null;
  readonly currency: string | null;
  readonly angles: readonly PreviousAngle[];
}

/** How the next round reads one earlier round: each angle's idea, its unused hooks best first, and its verdict. */
export function previousRoundOf(
  title: string | null,
  currency: string | null,
  angles: Proposals["angles"],
  results: readonly AngleResult[],
): PreviousRound {
  const byAngle = new Map(results.map((result) => [result.angleId, result]));
  return {
    title,
    currency,
    angles: angles.map((angle) => {
      const result = byAngle.get(angle.id);
      return {
        title: angle.title,
        family: angle.family,
        format: angle.format ?? null,
        missingBelief: angle.missingBelief ?? null,
        hook: angle.hook,
        otherHooks: [...(angle.hookOptions ?? [])]
          .sort((a, b) => b.score - a.score)
          .map(({ text }) => text)
          .filter((text) => text !== angle.hook),
        hypothesis: angle.hypothesis,
        verdict: result?.verdict ?? "not_launched",
        spend: result?.spend ?? 0,
        purchases: result?.purchases ?? 0,
        roas: result?.roas ?? null,
      };
    }),
  };
}
