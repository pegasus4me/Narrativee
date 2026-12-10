import { eq } from "drizzle-orm";
import { db } from "../../auth/auth";
import { brand } from "../../auth/schema/schema";
import { trustpilotDomain } from "../../Brand/brand-listening";
import { categorySearchQuery } from "../../competitors/social-insight";
import {
  jevClassifier,
  researchProduct,
  tregProductResearchReader,
  type ProductResearch,
} from "../../product-research";
import { meteredOpenAI } from "../../usage/openai";
import { billable } from "../../usage/operations";
import type { HarnessContext } from "./harness.schema";

const DEFAULT_QUERY_MODEL = "gpt-5.6-luna";

/** The brand's site as Trustpilot files it, read from Brand Brain. */
async function brandDomain(brandId: string): Promise<string | null> {
  const [row] = await db
    .select({ url: brand.url })
    .from(brand)
    .where(eq(brand.id, brandId));
  return trustpilotDomain(row?.url ?? null);
}

/**
 * The run's product research: the category search a shopper types, then what buyers say on
 * Trustpilot, Amazon, Reddit and TikTok. Undefined when the server has no treg or OpenAI key.
 */
export function productResearchFor(
  userId: string,
  context: HarnessContext,
): (() => Promise<ProductResearch>) | undefined {
  const reader = tregProductResearchReader();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!reader || !apiKey) return undefined;
  return async () => {
    const client = meteredOpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL ?? DEFAULT_QUERY_MODEL;
    // The query model bills the brand owner's credits like the rest of the run.
    const query = await billable(userId, "creative_harness_model", () =>
      categorySearchQuery(client, model, {
        name: context.brandName,
        products: [context.product],
      }),
    );
    // shortcut: treg and Jev calls go on the server's keys unmetered (about $0.02 and $0.01 a run), as brand listening does; meter them when research grows.
    return researchProduct(
      reader,
      {
        query,
        brandName: context.brandName,
        brandDomain: await brandDomain(context.brandId),
        competitorDomains: (context.competitors ?? [])
          .filter(({ type, domain }) => type === "direct" && domain)
          .map(({ domain }) => trustpilotDomain(domain) ?? domain!),
      },
      jevClassifier(),
    );
  };
}
