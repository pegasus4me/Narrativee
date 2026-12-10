import { pool } from "../../auth/auth";
import {
  referenceAdCandidates,
  type BriefAngle,
  type ReferenceAd,
} from "./angle-ad-brief";
import type { AngleAdStatus, AngleAds } from "./angle-ads.types";
import type { HarnessRun } from "./harness.store";

/** What making one run's ads needs, read once at the start of the job. */
export interface AngleAdJob {
  readonly runId: string;
  readonly projectId: string;
  readonly brandId: string;
  readonly userId: string;
  readonly productId: string;
  /** The angles still waiting for their ad, in proposal order. */
  readonly angles: readonly BriefAngle[];
  readonly candidates: readonly ReferenceAd[];
}

type RunAds = Pick<HarnessRun, "checkpoint" | "decisions"> & {
  readonly angle_ads: AngleAds;
};

/** The approved angles this run delivered that have no ad yet; angles kept from an earlier pass had their chance. */
export function anglesNeedingAds(run: RunAds): BriefAngle[] {
  const earlier = new Set(
    (run.checkpoint.previousAngles ?? []).map(({ id }) => id),
  );
  return (run.checkpoint.proposals?.angles ?? []).filter(
    ({ id }) =>
      run.decisions[id]?.decision === "approved" &&
      !earlier.has(id) &&
      !run.angle_ads[id],
  );
}

/** Queues an ad for each approved angle that has none; returns the queued angle IDs. */
export async function queueAngleAds(runId: string): Promise<string[]> {
  const {
    rows: [run],
  } = await pool.query<RunAds>(
    "SELECT checkpoint,decisions,angle_ads FROM creative_run WHERE id=$1 AND status='completed'",
    [runId],
  );
  if (!run) return [];
  const ids = anglesNeedingAds(run).map(({ id }) => id);
  if (!ids.length) return [];
  const queued = Object.fromEntries(
    ids.map((id) => [id, { state: "queued" } satisfies AngleAdStatus]),
  );
  // Merged under what is there, so a concurrent update never loses a finished ad.
  await pool.query(
    "UPDATE creative_run SET angle_ads=$2::jsonb || angle_ads WHERE id=$1",
    [runId, JSON.stringify(queued)],
  );
  return ids;
}

/** The angles whose ad failed, queued again; null when the run is not this user's finished run. */
export async function requeueFailedAds(
  projectId: string,
  userId: string,
  runId: string,
): Promise<string[] | null> {
  const {
    rows: [run],
  } = await pool.query<{ angle_ads: AngleAds }>(
    "SELECT angle_ads FROM creative_run WHERE id=$1 AND project_id=$2 AND user_id=$3 AND status='completed'",
    [runId, projectId, userId],
  );
  if (!run) return null;
  const ids = Object.entries(run.angle_ads ?? {})
    .filter(([, status]) => status.state === "failed")
    .map(([id]) => id);
  if (!ids.length) return [];
  const queued = Object.fromEntries(
    ids.map((id) => [id, { state: "queued" } satisfies AngleAdStatus]),
  );
  await pool.query(
    "UPDATE creative_run SET angle_ads=angle_ads || $2::jsonb WHERE id=$1",
    [runId, JSON.stringify(queued)],
  );
  return ids;
}

/** The queued angles of a run with everything their ads are made from; null when nothing waits. */
export async function loadAngleAdJob(
  runId: string,
): Promise<AngleAdJob | null> {
  const {
    rows: [run],
  } = await pool.query<HarnessRun & { angle_ads: AngleAds }>(
    "SELECT * FROM creative_run WHERE id=$1",
    [runId],
  );
  if (!run) return null;
  const angles = (run.checkpoint.proposals?.angles ?? []).filter(
    ({ id }) => run.angle_ads[id]?.state === "queued",
  );
  if (!angles.length) return null;
  return {
    runId,
    projectId: run.project_id,
    brandId: run.context.brandId,
    userId: run.user_id,
    productId: run.context.product.id,
    angles,
    candidates: referenceAdCandidates(run.checkpoint),
  };
}

/** Records where one angle's ad stands. */
export async function setAngleAdStatus(
  runId: string,
  angleId: string,
  status: AngleAdStatus,
): Promise<void> {
  await pool.query(
    "UPDATE creative_run SET angle_ads=angle_ads || jsonb_build_object($2::text,$3::jsonb) WHERE id=$1",
    [runId, angleId, JSON.stringify(status)],
  );
}
