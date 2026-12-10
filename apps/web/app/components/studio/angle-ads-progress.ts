import type { AngleAds } from "@/lib/api/harness";

/** How far the ads of a finished run are, as the server reports them. */
export interface AdsProgress {
  readonly made: number;
  readonly total: number;
  readonly isMaking: boolean;
  /** Why an ad could not be made, when one could not; the first reason stands for all. */
  readonly error: string | null;
}

/** Sums each angle's ad into one progress line. */
export function angleAdsProgress(angleAds: AngleAds | undefined): AdsProgress {
  const statuses = Object.values(angleAds ?? {});
  const failure = statuses.find((status) => status.state === "failed");
  return {
    made: statuses.filter(({ state }) => state === "done").length,
    total: statuses.length,
    isMaking: statuses.some(
      ({ state }) => state === "queued" || state === "running",
    ),
    error: failure?.state === "failed" ? failure.error : null,
  };
}
