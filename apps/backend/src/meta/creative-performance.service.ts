import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "../auth/auth";
import {
  creativeAdLink,
  metaAdImageInsightDaily,
  metaAdInsightDaily,
  metaConnection,
  studioAsset,
  studioProject,
} from "../auth/schema/schema";
import { matchAdsToAssets } from "./creative-match";
import {
  buildPerformanceReport,
  type PerformanceReport,
} from "./creative-report";
import {
  fetchAccountAds,
  fetchAccountImageNames,
  fetchAd,
  fetchAdImageInsights,
  fetchAdInsights,
} from "./meta-ads";
import { decryptMetaToken, MetaError } from "./meta-oauth";

const DAY_MS = 86_400_000;
// Meta keeps revising conversions inside its attribution window, so recent days are always re-pulled.
const RESYNC_DAYS = 7;
const FIRST_SYNC_DAYS = 30;
const INSERT_CHUNK = 500;

/** Loads a brand's live Meta token, failing when it is missing or expired. */
export async function connectedMeta(brandId: string) {
  const [connection] = await db
    .select()
    .from(metaConnection)
    .where(eq(metaConnection.brandId, brandId));
  if (!connection || connection.expiresAt <= new Date())
    throw new MetaError(409, "Connect Meta to access your ad accounts.");
  return {
    connection,
    token: decryptMetaToken(connection.encryptedAccessToken, brandId),
  };
}

/** The brand's live Meta token and chosen ad account, failing with 409 when either is missing. */
export async function connectedAdAccount(brandId: string) {
  const { connection, token } = await connectedMeta(brandId);
  if (!connection.adAccountId)
    throw new MetaError(409, "Choose a Meta ad account first.");
  return { token, accountId: connection.adAccountId };
}

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

function chunks<T>(items: readonly T[]): T[][] {
  const result: T[][] = [];
  for (let start = 0; start < items.length; start += INSERT_CHUNK)
    result.push(items.slice(start, start + INSERT_CHUNK));
  return result;
}

function brandAssets(brandId: string, condition?: SQL) {
  return db
    .select({ id: studioAsset.id })
    .from(studioAsset)
    .innerJoin(studioProject, eq(studioProject.id, studioAsset.projectId))
    .where(and(eq(studioProject.brandId, brandId), condition));
}

async function syncLinks(brandId: string, token: string, accountId: string) {
  const [ads, imageNames, assets] = await Promise.all([
    fetchAccountAds(token, accountId),
    fetchAccountImageNames(token, accountId),
    brandAssets(brandId),
  ]);
  const matches = matchAdsToAssets(ads, imageNames, assets);
  // shortcut: an auto link the user deleted comes back on the next sync; store rejections if that becomes a complaint.
  for (const batch of chunks(matches))
    await db
      .insert(creativeAdLink)
      .values(
        batch.map((match) => ({
          assetId: match.assetId,
          brandId,
          metaAdId: match.adId,
          method: match.method,
          imageHash: match.imageHash,
        })),
      )
      // Keep the link's method (a manual link stays manual) but learn its image hash once known.
      .onConflictDoUpdate({
        target: [creativeAdLink.assetId, creativeAdLink.metaAdId],
        set: {
          imageHash: sql`coalesce(excluded.image_hash, ${creativeAdLink.imageHash})`,
        },
      });
  return matches.length;
}

async function syncWindow(brandId: string) {
  const [existing] = await db
    .select({ adId: metaAdInsightDaily.metaAdId })
    .from(metaAdInsightDaily)
    .where(eq(metaAdInsightDaily.brandId, brandId))
    .limit(1);
  const now = Date.now();
  const days = existing ? RESYNC_DAYS : FIRST_SYNC_DAYS;
  return { since: isoDay(now - days * DAY_MS), until: isoDay(now) };
}

async function syncInsights(
  brandId: string,
  token: string,
  accountId: string,
  window: { since: string; until: string },
) {
  const rows = await fetchAdInsights(
    token,
    accountId,
    window.since,
    window.until,
  );
  for (const batch of chunks(rows))
    await db
      .insert(metaAdInsightDaily)
      .values(
        batch.map((row) => ({
          brandId,
          metaAdId: row.adId,
          date: row.date,
          adName: row.adName,
          currency: row.currency,
          spend: row.spend,
          impressions: row.impressions,
          clicks: row.clicks,
          purchases: row.purchases,
          purchaseValue: row.purchaseValue,
          attributionSetting: row.attributionSetting,
        })),
      )
      .onConflictDoUpdate({
        target: [
          metaAdInsightDaily.brandId,
          metaAdInsightDaily.metaAdId,
          metaAdInsightDaily.date,
        ],
        set: {
          adName: sql`excluded.ad_name`,
          currency: sql`excluded.currency`,
          spend: sql`excluded.spend`,
          impressions: sql`excluded.impressions`,
          clicks: sql`excluded.clicks`,
          purchases: sql`excluded.purchases`,
          purchaseValue: sql`excluded.purchase_value`,
          attributionSetting: sql`excluded.attribution_setting`,
          syncedAt: new Date(),
        },
      });
  return rows.length;
}

// The breakdown is a bonus on top of ad-level numbers, so a Meta refusal must not fail the sync.
async function syncImageInsights(
  brandId: string,
  token: string,
  accountId: string,
  window: { since: string; until: string },
) {
  let rows;
  try {
    rows = await fetchAdImageInsights(
      token,
      accountId,
      window.since,
      window.until,
    );
  } catch (error) {
    if (error instanceof MetaError && error.status === 409) throw error;
    console.error("Meta image breakdown unavailable", brandId, error);
    return 0;
  }
  for (const batch of chunks(rows))
    await db
      .insert(metaAdImageInsightDaily)
      .values(
        batch.map(({ adId, ...row }) => ({ brandId, metaAdId: adId, ...row })),
      )
      .onConflictDoUpdate({
        target: [
          metaAdImageInsightDaily.brandId,
          metaAdImageInsightDaily.metaAdId,
          metaAdImageInsightDaily.imageHash,
          metaAdImageInsightDaily.date,
        ],
        set: {
          spend: sql`excluded.spend`,
          impressions: sql`excluded.impressions`,
          clicks: sql`excluded.clicks`,
          purchases: sql`excluded.purchases`,
          purchaseValue: sql`excluded.purchase_value`,
          syncedAt: new Date(),
        },
      });
  return rows.length;
}

/** Links new ads to creatives and refreshes daily Meta insights for one brand. */
export async function syncCreativePerformance(
  brandId: string,
): Promise<{ links: number; insightRows: number; imageInsightRows: number }> {
  const { token, accountId } = await connectedAdAccount(brandId);
  const links = await syncLinks(brandId, token, accountId);
  const window = await syncWindow(brandId);
  const insightRows = await syncInsights(brandId, token, accountId, window);
  const imageInsightRows = await syncImageInsights(
    brandId,
    token,
    accountId,
    window,
  );
  return { links, insightRows, imageInsightRows };
}

/** Lists the connected account's ads so the user can link one by hand. */
export async function listAccountAds(brandId: string) {
  const { token, accountId } = await connectedAdAccount(brandId);
  const ads = await fetchAccountAds(token, accountId);
  return ads.map(({ id, name, thumbnailUrl }) => ({ id, name, thumbnailUrl }));
}

/** Ties a creative to an ad by hand, after checking both belong to this brand. */
export async function linkCreativeManually(
  brandId: string,
  assetId: string,
  adId: string,
): Promise<void> {
  const [asset] = await brandAssets(brandId, eq(studioAsset.id, assetId));
  if (!asset) throw new MetaError(404, "Creative not found.");
  const { token, accountId } = await connectedAdAccount(brandId);
  const ad = await fetchAd(token, adId);
  if (ad.accountId !== accountId)
    throw new MetaError(400, "This ad is not in the connected ad account.");
  await db
    .insert(creativeAdLink)
    .values({ assetId, brandId, metaAdId: adId, method: "manual" })
    .onConflictDoUpdate({
      target: [creativeAdLink.assetId, creativeAdLink.metaAdId],
      set: { method: "manual" },
    });
}

/** Removes one creative↔ad link. */
export async function unlinkCreative(
  brandId: string,
  assetId: string,
  adId: string,
): Promise<void> {
  await db
    .delete(creativeAdLink)
    .where(
      and(
        eq(creativeAdLink.brandId, brandId),
        eq(creativeAdLink.assetId, assetId),
        eq(creativeAdLink.metaAdId, adId),
      ),
    );
}

/** Which creatives a report covers: one creative file (project), a whole campaign, or the whole brand. */
export type ReportScope =
  | { readonly kind: "project"; readonly id: string }
  | { readonly kind: "campaign"; readonly id: string }
  | { readonly kind: "brand" };

const metricColumns = {
  spend: z.coerce.number(),
  purchases: z.coerce.number(),
  purchaseValue: z.coerce.number(),
};
const linkRowSchema = z.object({
  assetId: z.string(),
  projectId: z.string(),
  adId: z.string(),
  imageHash: z.string().nullable(),
  creativesInAd: z.number(),
});
const adDayRowSchema = z.object({
  adId: z.string(),
  date: z.string(),
  currency: z.string(),
  ...metricColumns,
});
const imageDayRowSchema = z.object({
  adId: z.string(),
  imageHash: z.string(),
  date: z.string(),
  ...metricColumns,
});

/** Performance of one creative file, campaign or the whole brand over the last `days`, in the ad account's currency. */
export async function readPerformanceReport(
  brandId: string,
  scope: ReportScope,
  days: number,
): Promise<PerformanceReport & { currency: string | null }> {
  const now = Date.now();
  const since = isoDay(now - (days - 1) * DAY_MS);
  const until = isoDay(now);
  const scopeFilter =
    scope.kind === "brand"
      ? sql`TRUE`
      : scope.kind === "project"
        ? sql`project.id = ${scope.id}`
        : sql`project.campaign_id = ${scope.id}`;
  const links = z.array(linkRowSchema).parse(
    (
      await db.execute(sql`
        SELECT link.asset_id AS "assetId", asset.project_id AS "projectId",
          link.meta_ad_id AS "adId", link.image_hash AS "imageHash",
          (SELECT count(*)::int FROM creative_ad_link other
            WHERE other.brand_id = link.brand_id AND other.meta_ad_id = link.meta_ad_id) AS "creativesInAd"
        FROM creative_ad_link link
        JOIN studio_asset asset ON asset.id = link.asset_id
        JOIN studio_project project ON project.id = asset.project_id
        WHERE link.brand_id = ${brandId} AND project.brand_id = ${brandId} AND ${scopeFilter}
      `)
    ).rows,
  );
  const adIds = [...new Set(links.map((link) => link.adId))];
  if (!adIds.length)
    return {
      currency: null,
      ...buildPerformanceReport({
        since,
        until,
        links: [],
        adDays: [],
        imageDays: [],
        creativesPerAd: new Map(),
      }),
    };
  const adIdList = sql.join(
    adIds.map((id) => sql`${id}`),
    sql`, `,
  );
  const [adDays, imageDays] = await Promise.all([
    db.execute(sql`
      SELECT meta_ad_id AS "adId", date::text AS date, currency,
        spend, purchases, purchase_value AS "purchaseValue"
      FROM meta_ad_insight_daily
      WHERE brand_id = ${brandId} AND date >= ${since} AND meta_ad_id IN (${adIdList})
    `),
    db.execute(sql`
      SELECT meta_ad_id AS "adId", image_hash AS "imageHash", date::text AS date,
        spend, purchases, purchase_value AS "purchaseValue"
      FROM meta_ad_image_insight_daily
      WHERE brand_id = ${brandId} AND date >= ${since} AND meta_ad_id IN (${adIdList})
    `),
  ]);
  const adDayRows = z.array(adDayRowSchema).parse(adDays.rows);
  return {
    currency: adDayRows[0]?.currency ?? null,
    ...buildPerformanceReport({
      since,
      until,
      links,
      adDays: adDayRows,
      imageDays: z.array(imageDayRowSchema).parse(imageDays.rows),
      creativesPerAd: new Map(
        links.map((link) => [link.adId, link.creativesInAd]),
      ),
    }),
  };
}

/** Drops all Meta-derived attribution data when a brand disconnects Meta. */
export async function forgetCreativePerformance(
  transaction: Pick<typeof db, "delete">,
  brandId: string,
): Promise<void> {
  await transaction
    .delete(creativeAdLink)
    .where(eq(creativeAdLink.brandId, brandId));
  await transaction
    .delete(metaAdInsightDaily)
    .where(eq(metaAdInsightDaily.brandId, brandId));
  await transaction
    .delete(metaAdImageInsightDaily)
    .where(eq(metaAdImageInsightDaily.brandId, brandId));
}
