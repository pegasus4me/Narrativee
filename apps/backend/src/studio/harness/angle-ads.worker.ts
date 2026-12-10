import { tasks } from "@trigger.dev/sdk";
import { asAccessError } from "../../billing/catalog";
import { asRejectedImageRequest } from "../../usage/openai";
import { loadBrandBrainContext } from "../../Brand/brand-brain/context";
import { downloadWebsiteImage } from "../../Brand/brand-brain/website-image";
import { decideVisualApproval } from "../approval.service";
import { storeUploadedProjectImage } from "../canvas/canvas.service";
import { campaignFormats } from "../campaign/campaign.output";
import type { CampaignOutput } from "../campaign/campaign.output";
import { runCreatorRequest } from "../creator.service";
import {
  loadAngleAdJob,
  queueAngleAds,
  requeueFailedAds,
  setAngleAdStatus,
  type AngleAdJob,
} from "./angle-ads.store";
import { makeAngleAds, type AngleAdsResult } from "./make-angle-ads";
import type { AngleAds } from "./angle-ads.types";
import { pool } from "../../auth/auth";

/** Every test ad is one 4:5 feed image, the format Meta shows most. */
const AD_OUTPUTS: CampaignOutput[] = [
  {
    platform: "facebook",
    formatId: campaignFormats.portrait_1080.id,
    width: campaignFormats.portrait_1080.width,
    height: campaignFormats.portrait_1080.height,
  },
];
const AD_LIBRARY_ORIGIN = "https://www.facebook.com";
const MAX_TEAM_REPLY_CHARS = 400;
const ignore = (): void => undefined;

type StudioReplyMessage = {
  readonly id: string;
  readonly content: string;
  readonly approval?: { readonly status: string } | null;
};

/** The visual proposal awaiting approval in a creator reply, as the Studio panel finds it. */
function pendingProposal(reply: {
  readonly assistantMessage: StudioReplyMessage;
  readonly approvalMessage?: StudioReplyMessage;
  readonly collaborationMessages?: readonly StudioReplyMessage[];
}): StudioReplyMessage | null {
  return (
    [
      reply.approvalMessage,
      reply.assistantMessage,
      ...(reply.collaborationMessages ?? []),
    ].find((message) => message?.approval?.status === "pending") ?? null
  );
}

/** The project's generated creatives, to tell which ones an ad added. */
async function generatedAssetIds(projectId: string): Promise<Set<string>> {
  const { rows } = await pool.query<{ id: string }>(
    "SELECT id FROM studio_asset WHERE project_id=$1 AND source='generated'",
    [projectId],
  );
  return new Set(rows.map(({ id }) => id));
}

/**
 * Makes one ad and returns the creatives it added.
 * shortcut: assumes nothing else generates in this project meanwhile, true while the Studio runs one job per creative; record the IDs in the campaign service if that changes.
 */
async function makeAdInStudio(
  job: AngleAdJob,
  brief: string,
  generation: Parameters<typeof runCreatorRequest>[7],
): Promise<readonly string[]> {
  const before = await generatedAssetIds(job.projectId);
  const reply = await runCreatorRequest(
    job.projectId,
    job.brandId,
    job.userId,
    brief,
    ignore,
    "team",
    AD_OUTPUTS,
    generation,
  );
  if (!reply) throw new Error("The creative no longer exists.");
  const proposal = pendingProposal(reply);
  // Without a proposal the team asked something; its words say why.
  if (!proposal)
    throw new Error(
      reply.assistantMessage.content.slice(0, MAX_TEAM_REPLY_CHARS),
    );
  const decided = await decideVisualApproval(
    job.projectId,
    job.userId,
    proposal.id,
    "approve",
    "",
    ignore,
  );
  if (decided.approvalMessage?.approval?.status !== "completed")
    throw new Error(
      "The team prepared an updated direction instead of the ad.",
    );
  return [...(await generatedAssetIds(job.projectId))].filter(
    (id) => !before.has(id),
  );
}

/** Makes the queued ads of one finished run with the real Studio. */
export async function executeAngleAds(runId: string): Promise<AngleAdsResult> {
  const job = await loadAngleAdJob(runId);
  if (!job) return { made: 0, failed: 0 };
  // shortcut: a job killed by its time limit leaves an ad "running"; add a start time if that happens.
  return makeAngleAds(job, {
    setStatus: (angleId, status) => setAngleAdStatus(runId, angleId, status),
    productPhotoIds: async () =>
      (await loadBrandBrainContext(job.brandId)).products?.find(
        ({ id }) => id === job.productId,
      )?.photoIds ?? [],
    importReference: async (imageUrl) => {
      const image = await downloadWebsiteImage(imageUrl, AD_LIBRARY_ORIGIN);
      return (
        await storeUploadedProjectImage(
          job.projectId,
          job.userId,
          image.bytes,
          image.mimeType,
        )
      ).id;
    },
    // The guard's own words say what went wrong; the client's wrapper only says "Connection error.".
    makeAd: (brief, generation) =>
      makeAdInStudio(job, brief, generation).catch((error: unknown) => {
        throw asRejectedImageRequest(error) ?? error;
      }),
    isFinal: (error) => asRejectedImageRequest(error) !== undefined,
    endsJob: (error) => asAccessError(error) !== undefined,
  }).catch(async (error: unknown) => {
    // A crash between ads must not leave the rest spinning forever.
    await failUnfinishedAds(
      runId,
      job,
      "The ads stopped before they were done. Make them from the Studio.",
    );
    throw error;
  });
}

/**
 * Queues an ad for each approved angle a finished run delivered and schedules the job that
 * makes them. Never throws: research is done either way, and the Studio can still make the ads.
 */
export async function startAngleAds(runId: string): Promise<void> {
  try {
    await scheduleAds(runId, await queueAngleAds(runId), "angle-ads");
  } catch (error) {
    await failSchedule(runId, error);
  }
}

/**
 * Queues the failed ads of the user's finished run again and schedules them.
 * Returns how many were queued, or null when the run is not theirs or not finished.
 */
export async function retryAngleAds(
  projectId: string,
  userId: string,
  runId: string,
): Promise<number | null> {
  const queued = await requeueFailedAds(projectId, userId, runId);
  if (!queued) return null;
  try {
    // A retry repeats the same angles, so its key must differ from the first job's.
    await scheduleAds(runId, queued, `angle-ads-retry:${Date.now()}`);
  } catch (error) {
    await failSchedule(runId, error);
    throw error;
  }
  return queued.length;
}

async function scheduleAds(
  runId: string,
  angleIds: readonly string[],
  keyPrefix: string,
): Promise<void> {
  if (!angleIds.length) return;
  await tasks.trigger(
    "angle-ads",
    { runId },
    { idempotencyKey: `${keyPrefix}:${runId}:${angleIds.join(",")}` },
  );
}

async function failSchedule(runId: string, error: unknown): Promise<void> {
  console.error(
    "The ads of a finished run could not be scheduled",
    runId,
    error,
  );
  await failQueuedAds(
    runId,
    "The ads could not be scheduled. Try again in a moment.",
  ).catch(ignore);
}

async function failQueuedAds(runId: string, error: string): Promise<void> {
  const job = await loadAngleAdJob(runId);
  if (job) await failUnfinishedAds(runId, job, error);
}

/** Fails the job's angles that have no finished ad yet. */
async function failUnfinishedAds(
  runId: string,
  job: AngleAdJob,
  error: string,
): Promise<void> {
  const {
    rows: [row],
  } = await pool.query<{ angle_ads: AngleAds }>(
    "SELECT angle_ads FROM creative_run WHERE id=$1",
    [runId],
  );
  for (const angle of job.angles) {
    const state = row?.angle_ads[angle.id]?.state;
    if (state === "queued" || state === "running")
      await setAngleAdStatus(runId, angle.id, { state: "failed", error });
  }
}
