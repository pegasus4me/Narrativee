import { schedules } from "@trigger.dev/sdk";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "../auth/auth";
import { brand, brandProduct } from "../auth/schema/schema";
import {
  categorySearchQuery,
  decodeSocialPost,
  spyOnSocial,
  tregSocialReader,
  type SocialSpyingResult,
} from "../competitors";
import { meteredOpenAI } from "../usage/openai";
import { billable } from "../usage/operations";
import {
  SOCIAL_SPYING_HOURS_UTC,
  hourlyCron,
} from "../Brand/brand-listening/research-schedule";

const PRODUCTS_FOR_CATEGORY = 5;
const PRODUCT_DESCRIPTION_CHARS = 300;

/** The brand's products, which say what category to search. */
async function brandProducts(
  brandId: string,
): Promise<{ name: string; description: string }[]> {
  const products = await db
    .select({ name: brandProduct.name, description: brandProduct.description })
    .from(brandProduct)
    .where(eq(brandProduct.brandId, brandId))
    .limit(PRODUCTS_FOR_CATEGORY);
  return products.map(({ name, description }) => ({
    name,
    description: description.slice(0, PRODUCT_DESCRIPTION_CHARS),
  }));
}

/** Once a day: decodes the most-watched new TikToks of competitors and of each spying brand's category. */
export const socialSpyingTask = schedules.task({
  id: "social-spying",
  cron: hourlyCron(SOCIAL_SPYING_HOURS_UTC),
  maxDuration: 1800,
  run: async () => {
    const reader = tregSocialReader();
    const apiKey = process.env.OPENAI_API_KEY;
    if (!reader || !apiKey)
      return { skipped: "TREG_TOKEN or OPENAI_API_KEY is not configured" };
    const model = process.env.OPENAI_MODEL ?? "gpt-5.6-luna";
    const client = meteredOpenAI({ apiKey });
    const brands = await db
      .select({ id: brand.id, name: brand.name, userId: brand.userId })
      .from(brand)
      .where(and(eq(brand.competitorSpying, true), isNotNull(brand.userId)));
    const day = new Date().toISOString().slice(0, 10);
    const totals = { added: 0, failed: 0, calls: 0 };
    for (const { id, name, userId } of brands) {
      if (!userId) continue;
      // The model calls bill the brand owner's credits; an account without access is skipped.
      const result: SocialSpyingResult = await billable(
        userId,
        "social_spying",
        async () =>
          spyOnSocial(id, {
            reader,
            decode: (input) => decodeSocialPost(client, model, input),
            categoryQuery: async () =>
              categorySearchQuery(client, model, {
                name,
                products: await brandProducts(id),
              }),
          }),
        `social-spying:${id}:${day}`,
      ).catch((error: unknown) => {
        // One brand's failure must not block the others.
        console.error("Social spying failed", id, error);
        return { read: 0, added: 0, failed: 1, calls: 0 };
      });
      totals.added += result.added;
      totals.failed += result.failed;
      totals.calls += result.calls;
    }
    return { brands: brands.length, ...totals };
  },
});
