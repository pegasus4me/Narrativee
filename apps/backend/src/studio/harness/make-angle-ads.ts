import type { CampaignGeneration } from "../campaign/campaign.types";
import {
  MAX_GENERATION_REFERENCES,
  buildAngleCreativeBrief,
  candidatesForAngle,
  type BriefAngle,
  type ReferenceAd,
} from "./angle-ad-brief";
import type { AngleAdJob } from "./angle-ads.store";
import type { AngleAdStatus } from "./angle-ads.types";

// Ad Library images expire; the next ranked ads stand in.
const REFERENCE_ATTEMPTS = 3;
// One retry absorbs a transient failure without hiding a persistent one.
const ATTEMPTS_PER_AD = 2;
const MAX_ERROR_CHARS = 400;
// Two hooks per idea: more doubles the image cost of a round for little extra signal.
const VARIATIONS_PER_ANGLE = 2;
export const MISSING_PRODUCT_PHOTO =
  "Add a photo of this product in Brand Brain, then make the ads from the Studio.";

/** What making ads reads and writes; the worker passes the real Studio, tests pass fakes. */
export interface AngleAdDependencies {
  readonly setStatus: (angleId: string, status: AngleAdStatus) => Promise<void>;
  readonly productPhotoIds: () => Promise<readonly string[]>;
  /** Stores a competitor ad's image in the project; returns its image ID. */
  readonly importReference: (imageUrl: string) => Promise<string>;
  /** Has the Studio team propose the ad from the brief, then approves it so the image renders; returns the creatives it made. */
  readonly makeAd: (
    brief: string,
    generation: CampaignGeneration,
  ) => Promise<readonly string[]>;
  /** Errors a retry of the same ad cannot fix, such as a request the image guard refuses. */
  readonly isFinal: (error: unknown) => boolean;
  /** Errors every remaining ad would hit too, such as running out of credits. */
  readonly endsJob: (error: unknown) => boolean;
}

/** What one job did. */
export interface AngleAdsResult {
  readonly made: number;
  readonly failed: number;
}

const errorText = (error: unknown): string =>
  (error instanceof Error ? error.message : "The ad could not be made.").slice(
    0,
    MAX_ERROR_CHARS,
  );

async function attachReference(
  angleId: string,
  candidates: readonly ReferenceAd[],
  importReference: AngleAdDependencies["importReference"],
): Promise<{ id: string; ad: ReferenceAd } | null> {
  for (const ad of candidatesForAngle(angleId, candidates).slice(
    0,
    REFERENCE_ATTEMPTS,
  )) {
    try {
      return { id: await importReference(ad.imageUrl), ad };
    } catch {
      // Try the next ranked ad.
    }
  }
  return null;
}

/** The angle's best hook and its best runner-up: two ads of one idea, so a result tells the idea from the hook. */
export function hooksToTest(angle: BriefAngle): string[] {
  const others = [...(angle.hookOptions ?? [])]
    .sort((a, b) => b.score - a.score)
    .map(({ text }) => text)
    .filter((text) => text !== angle.hook);
  return [angle.hook, ...others].slice(0, VARIATIONS_PER_ANGLE);
}

/** One ad, retried once; the error when both attempts fail or one cannot be fixed by a retry. */
async function makeVariant(
  brief: string,
  generation: CampaignGeneration,
  deps: AngleAdDependencies,
): Promise<{ assetIds: readonly string[] } | { error: unknown }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS_PER_AD; attempt++) {
    try {
      return { assetIds: await deps.makeAd(brief, generation) };
    } catch (error) {
      lastError = error;
      if (deps.isFinal(error) || deps.endsJob(error)) break;
    }
  }
  return { error: lastError };
}

async function makeOne(
  angle: BriefAngle,
  job: AngleAdJob,
  photoIds: readonly string[],
  deps: AngleAdDependencies,
): Promise<{ status: AngleAdStatus; endsJob: boolean }> {
  const reference = await attachReference(
    angle.id,
    job.candidates,
    deps.importReference,
  );
  const styleReferenceIds = reference ? [reference.id] : [];
  const generation: CampaignGeneration = {
    productId: job.productId,
    referenceIds: [
      ...photoIds.slice(
        0,
        MAX_GENERATION_REFERENCES - styleReferenceIds.length,
      ),
      ...styleReferenceIds,
    ],
    styleReferenceIds,
  };
  const assetIds: string[] = [];
  let hasMade = false;
  let lastError: unknown;
  for (const hook of hooksToTest(angle)) {
    const brief = buildAngleCreativeBrief(
      { ...angle, hook },
      reference ? [reference.ad] : [],
    );
    const made = await makeVariant(brief, generation, deps);
    if ("error" in made) {
      lastError = made.error;
      if (deps.endsJob(lastError)) break;
      continue;
    }
    hasMade = true;
    assetIds.push(...made.assetIds);
  }
  // One variation made is a test; only a first failure fails the angle.
  if (hasMade)
    return {
      status: {
        state: "done",
        basedOn: reference ? [reference.ad.advertiser] : [],
        assetIds,
      },
      endsJob: false,
    };
  return {
    status: { state: "failed", error: errorText(lastError) },
    endsJob: deps.endsJob(lastError),
  };
}

/**
 * Makes one ad per queued angle, one after another (the Studio runs one job per creative),
 * each following a different top-ranked competitor ad. A failed ad never stops the next;
 * an error every ad would hit (credits) fails the rest with the same reason.
 */
export async function makeAngleAds(
  job: AngleAdJob,
  deps: AngleAdDependencies,
): Promise<AngleAdsResult> {
  const photoIds = await deps.productPhotoIds();
  let made = 0;
  let failed = 0;
  let finalError: string | null = photoIds.length
    ? null
    : MISSING_PRODUCT_PHOTO;
  for (const angle of job.angles) {
    if (finalError) {
      await deps.setStatus(angle.id, { state: "failed", error: finalError });
      failed++;
      continue;
    }
    await deps.setStatus(angle.id, { state: "running" });
    const { status, endsJob } = await makeOne(angle, job, photoIds, deps).catch(
      (error: unknown) => ({
        status: { state: "failed", error: errorText(error) } as const,
        endsJob: deps.endsJob(error),
      }),
    );
    await deps.setStatus(angle.id, status);
    if (status.state === "done") made++;
    else failed++;
    if (endsJob && status.state === "failed") finalError = status.error;
  }
  return { made, failed };
}
