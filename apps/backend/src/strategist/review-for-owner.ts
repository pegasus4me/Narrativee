import { meteredOpenAI } from "../usage/openai";
import { billable } from "../usage/operations";
import { reviewBrand, type ReviewResult } from "./review-brand";
import { askForReview } from "./strategist-review";
import { loadReviewMaterials, saveReview } from "./strategist.store";

/**
 * One strategist review for one brand, billed to its owner under `pass`.
 * Never throws: a failed brand reports "failed" so the daily task carries on.
 */
export async function reviewForOwner(
  brandId: string,
  userId: string,
  pass: string,
): Promise<ReviewResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { status: "failed" };
  const model = process.env.OPENAI_MODEL ?? "gpt-5.6-luna";
  const client = meteredOpenAI({ apiKey });
  try {
    return await billable(
      userId,
      "strategist_review",
      async () => {
        const materials = await loadReviewMaterials(brandId, userId);
        if (!materials) return { status: "failed" } as const;
        return reviewBrand(materials, {
          ask: (input, slots) => askForReview(client, model, input, slots),
          save: (outcome) => saveReview(brandId, outcome),
        });
      },
      `strategist-review:${brandId}:${pass}`,
    );
  } catch (error) {
    console.error("Strategist review failed", brandId, error);
    return { status: "failed" };
  }
}
