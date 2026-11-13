import { sql } from "drizzle-orm";
import { db } from "../auth/auth";
import { adCheckLead } from "../auth/schema/schema";

/** Stores the account's email in the app's own database only; a returning email keeps one row and counts its runs. */
export async function saveAdCheckLead(lead: {
  readonly email: string;
  readonly url: string;
  readonly competitors: readonly string[];
  readonly country: string;
}): Promise<void> {
  const competitors = [...lead.competitors];
  await db
    .insert(adCheckLead)
    .values({
      email: lead.email,
      url: lead.url,
      competitors,
      country: lead.country,
    })
    .onConflictDoUpdate({
      target: adCheckLead.email,
      set: {
        url: lead.url,
        competitors,
        country: lead.country,
        runs: sql`${adCheckLead.runs} + 1`,
        lastRunAt: new Date(),
      },
    });
}
