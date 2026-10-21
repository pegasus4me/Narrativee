import { task } from "@trigger.dev/sdk";
import { z } from "zod";
import { executeHarness } from "../studio/harness/harness.worker";

export const creativeHarnessTask = task({
  id: "creative-harness",
  maxDuration: 1800,
  retry: {
    maxAttempts: 3,
    minTimeoutInMs: 100_000,
    maxTimeoutInMs: 120_000,
    factor: 1,
  },
  run: async (payload: unknown, { ctx }) => {
    const { runId } = z
      .object({ runId: z.string().uuid() })
      .strict()
      .parse(payload);
    await executeHarness(runId, ctx.attempt.number >= 3);
    return { runId };
  },
});
