import type { HarnessRun } from "./harness.store";

/**
 * A finished round's angles and ads are the user's work: only an explicit revision may reopen it.
 * A plain message to a finished round is refused, so a question never wipes the angles.
 */
export function refusesFinishedRound(
  run: Pick<HarnessRun, "status" | "checkpoint"> | null,
  revise: boolean | undefined,
): boolean {
  return (
    !revise &&
    Boolean(run?.checkpoint.proposals) &&
    (run?.status === "completed" || run?.status === "awaiting_review")
  );
}
