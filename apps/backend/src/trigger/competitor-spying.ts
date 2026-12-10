import { schedules } from "@trigger.dev/sdk";
import { eq } from "drizzle-orm";
import { db } from "../auth/auth";
import { brand } from "../auth/schema/schema";
import { searchCompanyAds } from "../ad-references/ad-references.service";
import { spyOnCompetitors } from "../competitors";
import {
  COMPETITOR_ADS_HOURS_UTC,
  hourlyCron,
} from "../Brand/brand-listening/research-schedule";

/** Twice a day: stores the Meta ads competitors launched for every brand with spying turned on. */
export const competitorSpyingTask = schedules.task({
  id: "competitor-spying",
  cron: hourlyCron(COMPETITOR_ADS_HOURS_UTC),
  maxDuration: 1800,
  run: async () => {
    // Meta's own API only lists ads shown in the EU, so US competitors would always come back empty.
    const tregToken = process.env.TREG_TOKEN;
    if (!tregToken) return { skipped: "TREG_TOKEN is not configured" };
    const brands = await db
      .select({ id: brand.id })
      .from(brand)
      .where(eq(brand.competitorSpying, true));
    let added = 0;
    let failed = 0;
    for (const { id } of brands) {
      const result = await spyOnCompetitors(id, (pageId) =>
        searchCompanyAds(pageId, tregToken),
      ).catch((error: unknown) => {
        // One brand's database or Meta failure must not block the others.
        console.error("Competitor spying failed", id, error);
        return { read: 0, added: 0, failed: 1 };
      });
      added += result.added;
      failed += result.failed;
    }
    return { brands: brands.length, added, failed };
  },
});
