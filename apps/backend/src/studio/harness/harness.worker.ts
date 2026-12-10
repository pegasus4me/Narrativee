import { respondWithAgent } from "../agent-collaboration";
import { billable, usageContext } from "../../usage/operations";
import { reserve, recordCall } from "../../usage/ledger";
import { pool } from "../../auth/auth";
import { runHarnessEngine } from "./harness.engine";
import { HarnessLimitError } from "./harness.progress";
import { AbortTaskRunError } from "@trigger.dev/sdk";
import {
  assertActive,
  claimRun,
  finishRun,
  readSteering,
  saveCheckpoint,
} from "./harness.store";
import { TregClient } from "./treg.client";
import { loadSocialInsights } from "../../competitors";
import { loadBrandVoice } from "../../Brand/brand-listening";
import { loadMarketTrends } from "../../market-trends";
import { loadSavedCompetitors } from "./harness.service";
import { loadStoredCompetitorAds } from "./stored-competitor-ads";
import { productResearchFor } from "./run-product-research";
import { readAccountHistory } from "../../meta/account-history.service";
import { loadPreviousRounds } from "./angle-results.service";
import { startAngleAds } from "./angle-ads.worker";
import { assertHarnessDatabase } from "./harness.database";
import { asAccessError } from "../../billing/catalog";

// About $0.002 per uncached ad page, so one visual per selected ad stays near $0.12 of the research budget.
const MAX_AD_DETAIL_LOOKUPS_PER_RUN = 60;

export async function executeHarness(runId: string, finalAttempt = true) {
  assertHarnessDatabase();
  const claimed = await claimRun(runId);
  if (!claimed) {
    const {
      rows: [row],
    } = await pool.query("SELECT status FROM creative_run WHERE id=$1", [
      runId,
    ]);
    if (row && ["queued", "running"].includes(row.status))
      throw new Error("Another worker still owns this run.");
    return;
  }
  const { run, token } = claimed;
  let lostLease = false;
  const heartbeat = setInterval(() => {
    void assertActive(runId, token).catch(() => {
      lostLease = true;
    });
  }, 20_000);
  heartbeat.unref();
  try {
    // Read fresh each execution, so resumed and older runs use Brand Brain as it is now.
    const context = {
      ...run.context,
      competitors: await loadSavedCompetitors(run.context.brandId),
      socialInsights: await loadSocialInsights(run.context.brandId),
      brandVoice: await loadBrandVoice(run.context.brandId),
      marketTrends: await loadMarketTrends(run.context.brandId),
      storedCompetitorAds: await loadStoredCompetitorAds(run.context.brandId),
      previousRounds: await loadPreviousRounds(run.project_id),
    };
    await runHarnessEngine({
      runId,
      userId: run.user_id,
      objective: run.objective,
      budgetMicro: run.budget_micro,
      context,
      researchProduct: productResearchFor(run.user_id, context),
      readAccountHistory: () => readAccountHistory(run.context.brandId),
      state: run.checkpoint,
      treg: new TregClient(),
      maxAdDetailLookups: MAX_AD_DETAIL_LOOKUPS_PER_RUN,
      readSteering: () => readSteering(runId),
      save: (state) => saveCheckpoint(runId, token, state),
      active: async () => {
        if (lostLease) throw new Error("The run was stopped.");
        await assertActive(runId, token);
      },
      respond: (request) =>
        billable(run.user_id, "creative_harness_model", () =>
          respondWithAgent(request),
        ),
      meterResearch: (ceiling, work) =>
        billable(run.user_id, "creative_harness_research", async () => {
          const operationId = usageContext.getStore()?.operationId;
          if (!operationId)
            throw new Error("A research operation is required.");
          const reservation = await reserve(
            operationId,
            "treg:research",
            { ceilingMicro: ceiling, source: "https://treg.to/integrate.md" },
            ceiling,
          );
          try {
            const result = await work();
            await recordCall(reservation, result.costMicro, {
              tregCallId: result.callId,
            });
            return result;
          } catch (error) {
            // Unknown outcomes are overhead in the credit ledger; the run keeps its budget reservation.
            await recordCall(reservation, 0, { costUnknown: true });
            throw error;
          }
        }),
    });
    await finishRun(runId, token, "completed");
    await startAngleAds(runId);
  } catch (error) {
    if (finalAttempt || error instanceof HarnessLimitError) {
      await finishRun(
        runId,
        token,
        "failed",
        error instanceof HarnessLimitError
          ? error.message
          : asAccessError(error)?.code === "INPUT_TOO_LARGE"
            ? "The saved research exceeded the agent's context limit. Resume to condense the evidence and continue."
            : (asAccessError(error)?.message ??
              "Research was interrupted. You can resume the saved run."),
      );
    } else {
      await pool.query(
        "UPDATE creative_run SET status='queued',worker_token=null,lease_until=null WHERE id=$1 AND worker_token=$2 AND status='running'",
        [runId, token],
      );
    }
    if (error instanceof HarnessLimitError)
      throw new AbortTaskRunError(error.message);
    throw error;
  } finally {
    clearInterval(heartbeat);
  }
}
