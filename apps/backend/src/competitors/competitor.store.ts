import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../auth/auth";
import { brandCompetitor } from "../auth/schema/schema";
import type { DiscoveredCompetitor } from "./competitor.schema";

export type BrandCompetitor = typeof brandCompetitor.$inferSelect;

/** The brand's current competitors, oldest first so the list keeps a stable order. */
export async function listCompetitors(
  brandId: string,
): Promise<BrandCompetitor[]> {
  return db
    .select()
    .from(brandCompetitor)
    .where(
      and(
        eq(brandCompetitor.brandId, brandId),
        isNull(brandCompetitor.archivedAt),
      ),
    )
    .orderBy(asc(brandCompetitor.createdAt));
}

/** Whether two competitors are the same brand: same name, domain or Meta page. */
function isSameCompetitor(
  a: Pick<DiscoveredCompetitor, "name" | "domain" | "metaPageId">,
  b: Pick<DiscoveredCompetitor, "name" | "domain" | "metaPageId">,
): boolean {
  return (
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase() ||
    (a.domain !== null && a.domain === b.domain) ||
    (a.metaPageId !== null && a.metaPageId === b.metaPageId)
  );
}

/**
 * Adds the agent's competitors the brand does not have yet. Archived rows count as
 * existing, so a competitor the user removed is not brought back by a later scan.
 */
export async function saveDiscoveredCompetitors(
  brandId: string,
  competitors: readonly DiscoveredCompetitor[],
): Promise<number> {
  const existing = await db
    .select({
      name: brandCompetitor.name,
      domain: brandCompetitor.domain,
      metaPageId: brandCompetitor.metaPageId,
    })
    .from(brandCompetitor)
    .where(eq(brandCompetitor.brandId, brandId));
  const added = competitors.filter(
    (competitor) =>
      !existing.some((saved) => isSameCompetitor(saved, competitor)),
  );
  if (!added.length) return 0;
  await db
    .insert(brandCompetitor)
    .values(added.map((competitor) => ({ ...competitor, brandId, source: "agent" as const })));
  return added.length;
}
