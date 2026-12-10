import type { RawReview, ReviewMaterials } from "./strategist-review";
import { checkReview, freeSlots, isQuiet } from "./strategist-review";
import type { ReviewOutcome } from "./strategist.types";

/** What a review did: wrote a new one, or skipped because nothing changed since the last. */
export type ReviewResult = { status: "reviewed"; proposals: number } | { status: "quiet" } | { status: "failed" };

/** What one review touches outside itself; the model and the store in production, fakes in tests. */
export interface ReviewDependencies {
  ask(materials: ReviewMaterials, slots: number): Promise<RawReview>;
  save(outcome: ReviewOutcome): Promise<void>;
}

/** One strategist review: skips a day with nothing new, otherwise asks the model and keeps only checked proposals. */
export async function reviewBrand(
  materials: ReviewMaterials,
  deps: ReviewDependencies,
): Promise<ReviewResult> {
  if (isQuiet(materials)) return { status: "quiet" };
  const slots = freeSlots(materials.openProposals.length);
  const raw = await deps.ask(materials, slots);
  const outcome = checkReview(
    raw,
    materials.findings,
    new Set(materials.products.map(({ id }) => id)),
    slots,
  );
  await deps.save(outcome);
  return { status: "reviewed", proposals: outcome.proposals.length };
}
