import { schedules } from "@trigger.dev/sdk";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "../auth/auth";
import { brand } from "../auth/schema/schema";
import { listeningPass } from "../Brand/brand-listening";
import {
  MARKET_TRENDS_HOURS_UTC,
  hourlyCron,
} from "../Brand/brand-listening/research-schedule";
import { watchMarketForOwner } from "../market-trends";

/** Once a day: reads the searches rising in every monitored brand's category on Google Trends. */
export const marketTrendsTask = schedules.task({
  id: "market-trends",
  cron: hourlyCron(MARKET_TRENDS_HOURS_UTC),
  maxDuration: 1800,
  run: async () => {
    if (!process.env.TREG_TOKEN || !process.env.OPENAI_API_KEY)
      return { skipped: "TREG_TOKEN or OPENAI_API_KEY is not configured" };
    // The workspace's monitoring switch covers trends as well as listening and competitors.
    const brands = await db
      .select({ id: brand.id, userId: brand.userId })
      .from(brand)
      .where(and(eq(brand.competitorSpying, true), isNotNull(brand.userId)));
    const pass = listeningPass();
    const totals = { read: 0, added: 0, analyzed: 0, failed: 0 };
    for (const { id, userId } of brands) {
      if (!userId) continue;
      // One brand's failure must not block the others; watchMarketForOwner never throws.
      const result = await watchMarketForOwner(id, userId, pass);
      totals.read += result.read;
      totals.added += result.added;
      totals.analyzed += result.analyzed;
      totals.failed += result.failed;
    }
    return { brands: brands.length, ...totals };
  },
});
