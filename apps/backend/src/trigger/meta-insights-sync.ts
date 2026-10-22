import { schedules } from "@trigger.dev/sdk";
import { and, gt, isNotNull } from "drizzle-orm";
import { db } from "../auth/auth";
import { metaConnection } from "../auth/schema/schema";
import { syncCreativePerformance } from "../meta/creative-performance.service";

export const metaInsightsSyncTask = schedules.task({
  id: "meta-insights-sync",
  cron: "0 5 * * *",
  maxDuration: 1800,
  run: async () => {
    const brands = await db
      .select({ brandId: metaConnection.brandId })
      .from(metaConnection)
      .where(
        and(
          isNotNull(metaConnection.adAccountId),
          gt(metaConnection.expiresAt, new Date()),
        ),
      );
    let failed = 0;
    // One brand's revoked token or Meta error must not block the others.
    for (const { brandId } of brands)
      await syncCreativePerformance(brandId).catch((error: unknown) => {
        failed++;
        console.error("Meta insights sync failed", brandId, error);
      });
    return { brands: brands.length, failed };
  },
});
