import { pool } from "../../auth/auth";
import type { LatestRound } from "../campaign-progress.types";
import { readPerformanceReport } from "../../meta/creative-performance.service";
import type { PerformanceMetrics } from "../../meta/creative-report";
import {
  judgeAngles,
  previousRoundOf,
  type AngleResult,
  type PreviousRound,
} from "./angle-results";

export type { PreviousAngle, PreviousRound } from "./angle-results";
import { nextRoundBrief } from "./next-round";
import type { HarnessRun } from "./harness.store";

// Long enough for any test to have run its course; a round's ads are judged on their whole life.
const RESULT_DAYS = 120;

/** A round's results per angle, in the ad account's currency. */
export interface RoundResults {
  readonly currency: string | null;
  readonly angles: readonly AngleResult[];
}

/**
 * Reads each delivered angle's Meta results from the daily sync and judges them.
 * Null until at least one angle's ad recorded the creatives it made.
 */
export async function readRoundResults(
  run: HarnessRun,
): Promise<RoundResults | null> {
  const angles = run.checkpoint.proposals?.angles ?? [];
  const angleAds = run.angle_ads ?? {};
  const tracked = angles.some(({ id }) => {
    const status = angleAds[id];
    return status?.state === "done" && status.assetIds?.length;
  });
  if (!tracked) return null;
  const report = await readPerformanceReport(
    run.context.brandId,
    { kind: "project", id: run.project_id },
    RESULT_DAYS,
  );
  const byAsset = new Map<string, PerformanceMetrics>(
    report.creatives.map(({ assetId, metrics }) => [assetId, metrics]),
  );
  const history = run.checkpoint.accountHistory;
  return {
    currency: report.currency ?? history?.currency ?? null,
    angles: judgeAngles(
      angles.map(({ id }) => id),
      angleAds,
      byAsset,
      history
        ? { roas: history.roas, minSpendToJudge: history.minSpendToJudge }
        : null,
    ),
  };
}

// The rounds just before shape the next test; older ones are already reflected in them.
const PREVIOUS_ROUNDS = 3;

/** The latest runs of the campaign's earlier rounds, with each angle's verdict, newest first. */
export async function loadPreviousRounds(
  projectId: string,
): Promise<PreviousRound[]> {
  const { rows } = await pool.query<
    HarnessRun & { round_title: string | null }
  >(
    `SELECT * FROM (
      SELECT DISTINCT ON (project.id) run.*, project.title AS round_title, project.created_at AS round_created_at
      FROM studio_project current
      JOIN studio_project project ON project.campaign_id = current.campaign_id
        AND project.brand_id = current.brand_id AND project.created_at < current.created_at
      JOIN creative_run run ON run.project_id = project.id
      WHERE current.id = $1 AND run.checkpoint ? 'proposals'
      ORDER BY project.id, run.created_at DESC
    ) latest ORDER BY round_created_at DESC LIMIT $2`,
    [projectId, PREVIOUS_ROUNDS],
  );
  return Promise.all(
    rows.map(async (run) => {
      const results = await readRoundResults(run);
      return previousRoundOf(
        run.round_title,
        results?.currency ?? null,
        run.checkpoint.proposals?.angles ?? [],
        results?.angles ?? [],
      );
    }),
  );
}

/** The brief for the round after this one, or null while its results are not all in. */
export async function nextRoundFor(run: HarnessRun): Promise<string | null> {
  const results = await readRoundResults(run);
  if (!results) return null;
  return nextRoundBrief(
    run.checkpoint.proposals?.angles ?? [],
    results.angles,
    run.checkpoint.accountHistory?.roas ?? null,
  );
}

/** Whether the campaign already has a round after this one. */
export async function hasLaterRound(projectId: string): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 FROM studio_project current
      JOIN studio_project later ON later.campaign_id = current.campaign_id
        AND later.created_at > current.created_at
      WHERE current.id = $1 LIMIT 1`,
    [projectId],
  );
  return rows.length > 0;
}

const isActive = (status: string) =>
  status === "queued" || status === "running";

/**
 * The newest round of a campaign with research: its live step, failed ads and verdicts, for the home list.
 * Null before the first research run.
 */
export async function latestRoundOf(
  campaignId: string,
): Promise<LatestRound | null> {
  const { rows } = await pool.query<HarnessRun & { rounds: string }>(
    `SELECT run.*, (SELECT count(*) FROM studio_project WHERE campaign_id = $1) AS rounds
      FROM studio_project project
      JOIN creative_run run ON run.project_id = project.id
      WHERE project.campaign_id = $1
      ORDER BY project.created_at DESC, run.created_at DESC LIMIT 1`,
    [campaignId],
  );
  const [run] = rows;
  if (!run) return null;
  // The home polls this for every campaign; Meta results only change with the daily sync.
  const cacheKey = `${run.id}:${run.rounds}:${new Date(run.updated_at).getTime()}:${JSON.stringify(run.angle_ads)}`;
  const cached = latestRoundCache.get(campaignId);
  if (
    cached &&
    cached.key === cacheKey &&
    Date.now() - cached.at < LATEST_ROUND_TTL_MS
  )
    return cached.value;
  const value = await buildLatestRound(run);
  latestRoundCache.set(campaignId, { key: cacheKey, at: Date.now(), value });
  return value;
}

// shortcut: one entry per campaign in this process's memory; move it to the database when the API runs on more than one instance.
const latestRoundCache = new Map<
  string,
  { key: string; at: number; value: LatestRound }
>();
const LATEST_ROUND_TTL_MS = 120_000;

async function buildLatestRound(run: HarnessRun): Promise<LatestRound> {
  const events = run.checkpoint.events ?? [];
  const results = await readRoundResults(run);
  const count = (verdict: string) =>
    results?.angles.filter((angle) => angle.verdict === verdict).length ?? 0;
  const live =
    results?.angles.filter(({ verdict }) => verdict !== "not_launched")
      .length ?? 0;
  return {
    projectId: run.project_id,
    adsWaitingDays: live ? null : await daysSinceLastAd(run),
    activity: isActive(run.status) ? (events.at(-1)?.message ?? null) : null,
    adsFailed: Object.values(run.angle_ads ?? {}).filter(
      ({ state }) => state === "failed",
    ).length,
    results: live
      ? {
          won: count("winning"),
          lost: count("losing"),
          spending: count("too_early"),
          isJudged:
            count("too_early") === 0 && !(await hasLaterRound(run.project_id)),
        }
      : null,
  };
}

const DAY_MS = 86_400_000;

/** Whole days since the newest creative of the run's ads was made; null when it made none. */
async function daysSinceLastAd(run: HarnessRun): Promise<number | null> {
  const assetIds = Object.values(run.angle_ads ?? {}).flatMap((status) =>
    status.state === "done" ? (status.assetIds ?? []) : [],
  );
  if (!assetIds.length) return null;
  const {
    rows: [row],
  } = await pool.query<{ made_at: Date | null }>(
    "SELECT max(created_at) AS made_at FROM studio_asset WHERE id = ANY($1::uuid[])",
    [assetIds],
  );
  return row?.made_at
    ? Math.floor((Date.now() - row.made_at.getTime()) / DAY_MS)
    : null;
}

/**
 * The campaign's newest round with each angle's verdict, for the daily review: what won, what
 * lost and what is still spending. Null before the first research run.
 */
export async function latestRoundVerdicts(
  campaignId: string,
): Promise<PreviousRound | null> {
  const {
    rows: [run],
  } = await pool.query<HarnessRun & { round_title: string | null }>(
    `SELECT run.*, project.title AS round_title FROM studio_project project
      JOIN creative_run run ON run.project_id = project.id
      WHERE project.campaign_id = $1 AND run.checkpoint ? 'proposals'
      ORDER BY project.created_at DESC, run.created_at DESC LIMIT 1`,
    [campaignId],
  );
  if (!run) return null;
  const results = await readRoundResults(run);
  return previousRoundOf(
    run.round_title,
    results?.currency ?? null,
    run.checkpoint.proposals?.angles ?? [],
    results?.angles ?? [],
  );
}
