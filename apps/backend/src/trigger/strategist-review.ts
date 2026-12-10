import { schedules } from "@trigger.dev/sdk";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "../auth/auth";
import { brand } from "../auth/schema/schema";
import { listeningPass } from "../Brand/brand-listening";
import { STRATEGIST_HOURS_UTC, hourlyCron } from "../Brand/brand-listening/research-schedule";
import { reviewForOwner } from "../strategist";

/** Once a day, after monitoring: the strategist reviews every monitored brand and proposes tests when the evidence is strong. */
export const strategistReviewTask = schedules.task({
  id: "strategist-review",
  cron: hourlyCron(STRATEGIST_HOURS_UTC),
  maxDuration: 1800,
  run: async () => {
    if (!process.env.OPENAI_API_KEY) return { skipped: "OPENAI_API_KEY is not configured" };
    const brands = await db
      .select({ id: brand.id, userId: brand.userId })
      .from(brand)
      .where(and(eq(brand.competitorSpying, true), isNotNull(brand.userId)));
    const pass = listeningPass();
    const totals = { reviewed: 0, quiet: 0, failed: 0, proposals: 0 };
    for (const { id, userId } of brands) {
      if (!userId) continue;
      // One brand's failure must not block the others; reviewForOwner never throws.
      const result = await reviewForOwner(id, userId, pass);
      totals[result.status]++;
      if (result.status === "reviewed") totals.proposals += result.proposals;
    }
    return { brands: brands.length, ...totals };
  },
});
