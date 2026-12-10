import { task } from "@trigger.dev/sdk";
import { z } from "zod";
import { executeAngleAds } from "../studio/harness/angle-ads.worker";

/** Makes the ads of a finished research run, one per approved angle. */
export const angleAdsTask = task({
  id: "angle-ads",
  // Each angle makes two ads (best hook and runner-up) of a few minutes each, with a retry each:
  // four angles take up to about 80 minutes.
  maxDuration: 7200,
  // A retry would pay again for ads already made; a failed ad says why and is remade from the Studio.
  retry: { maxAttempts: 1 },
  run: async (payload: unknown) => {
    const { runId } = z
      .object({ runId: z.string().uuid() })
      .strict()
      .parse(payload);
    return { runId, ...(await executeAngleAds(runId)) };
  },
});
