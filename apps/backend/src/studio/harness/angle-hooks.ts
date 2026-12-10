import { z } from "zod";

/** Hooks written per angle before one is kept; fewer is no real choice, more buries the reasons. */
export const MIN_HOOK_OPTIONS = 2;
export const MAX_HOOK_OPTIONS = 6;
const MIN_HOOK_SCORE = 1;
const MAX_HOOK_SCORE = 5;

/**
 * One hook the specialist considered for an angle, scored on whether it stops the scroll,
 * is specific, uses the buyers' words or a signal, says why this product, and claims only facts.
 */
export const hookOptionSchema = z
  .object({
    text: z.string().min(1).max(500),
    score: z.number().int().min(MIN_HOOK_SCORE).max(MAX_HOOK_SCORE),
    /** One line on why it scored so: what makes it stop the scroll, or what holds it back. */
    reason: z.string().min(1).max(300),
  })
  .strict();

export type HookOption = z.infer<typeof hookOptionSchema>;

/** The best-scored option; on a tie the model's own pick stands, else the first written. */
export function bestHook(
  options: readonly HookOption[],
  picked: string,
): string {
  const top = Math.max(...options.map(({ score }) => score));
  const best = options.filter(({ score }) => score === top);
  return (best.find(({ text }) => text === picked) ?? best[0]!).text;
}

/** Makes each angle's hook its best-scored option before the draft is validated, so the ad uses the winner. */
export function withBestHooks(draft: unknown): unknown {
  const record = draft as { angles?: unknown };
  if (!Array.isArray(record?.angles)) return draft;
  return {
    ...record,
    angles: record.angles.map(
      (angle: { hook?: unknown; hookOptions?: unknown }) => {
        const parsed = z
          .array(hookOptionSchema)
          .min(1)
          .safeParse(angle?.hookOptions);
        if (!parsed.success) return angle;
        return {
          ...angle,
          hook: bestHook(parsed.data, String(angle.hook ?? "")),
        };
      },
    ),
  };
}
