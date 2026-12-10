import type { AngleResult } from "./angle-results";
import { MAX_STEERING_CHARS } from "./harness.schema";

/** What the next round needs to know about one angle of the round just judged. */
export interface JudgedAngle {
  readonly id: string;
  readonly title: string;
  readonly hook: string;
  readonly hookOptions?: readonly {
    readonly text: string;
    readonly score: number;
  }[];
}

const titles = (angles: readonly JudgedAngle[]) =>
  angles.map(({ title }) => `"${title}"`).join(", ");

/** The best-scored hook the angle's ad did not use: the next one to try on a winner. */
const nextHook = (angle: JudgedAngle): string | null =>
  [...(angle.hookOptions ?? [])]
    .sort((a, b) => b.score - a.score)
    .find(({ text }) => text !== angle.hook)?.text ?? null;

/**
 * The brief that starts the next round once every live ad of this one was judged:
 * build on winners with their next hook, drop losers, push on-par ideas only with a new hook.
 * Null while an ad is still spending or none went live.
 */
export function nextRoundBrief(
  angles: readonly JudgedAngle[],
  results: readonly AngleResult[],
  accountRoas: number | null,
): string | null {
  const verdict = new Map(
    results.map(({ angleId, verdict }) => [angleId, verdict]),
  );
  const live = angles.filter(
    (angle) => (verdict.get(angle.id) ?? "not_launched") !== "not_launched",
  );
  if (!live.length || live.some(({ id }) => verdict.get(id) === "too_early"))
    return null;
  const by = (wanted: string) =>
    live.filter(({ id }) => verdict.get(id) === wanted);
  const winners = by("winning");
  const losers = by("losing");
  const onPar = [...by("flat"), ...by("unjudged")];
  return [
    "Next round, built on the last round's Meta results.",
    ...winners.map((angle) => {
      const hook = nextHook(angle);
      return `Build on "${angle.title}", which beat the account average${hook ? `: try the hook "${hook}" or a new visual` : " with a new hook or visual"}.`;
    }),
    onPar.length
      ? `Push ${titles(onPar)} only with a clearly different hook: they did no better than average.`
      : "",
    losers.length
      ? `Drop ${titles(losers)}: do not bring these ideas back in other words.`
      : "",
    winners.length
      ? "Change one thing per ad so the result says why: the hook first; once it keeps winning, the missing belief, the buyer or the desire."
      : "No bet beat the average: try new angles from the strongest buyer pains and objections.",
    accountRoas
      ? `A win: ROAS above the account's ${accountRoas.toFixed(1)}×.`
      : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_STEERING_CHARS);
}
