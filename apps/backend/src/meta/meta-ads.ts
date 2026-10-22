import { z } from "zod";
import { graphRequest, MetaError } from "./meta-oauth";

// shortcut: caps one sync at 50 pages (10k ads, 25k insight rows); switch to async insight jobs for bigger accounts.
const MAX_PAGES = 50;
const PURCHASE_ACTIONS = ["omni_purchase", "purchase"] as const;

const pageSchema = z.object({
  data: z.array(z.unknown()),
  paging: z
    .object({
      next: z.string().optional(),
      cursors: z.object({ after: z.string().optional() }).optional(),
    })
    .optional(),
});

async function allPages(
  path: string,
  params: URLSearchParams,
  token: string,
): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = pageSchema.parse(
      await graphRequest(path, new URLSearchParams(params), token),
    );
    rows.push(...result.data);
    const after = result.paging?.next && result.paging.cursors?.after;
    if (!after) return rows;
    params.set("after", after);
  }
  return rows;
}

const hashHolder = z.object({ image_hash: z.string().optional() });
const creativeSchema = z.object({
  thumbnail_url: z.string().optional(),
  image_hash: z.string().optional(),
  url_tags: z.string().optional(),
  asset_feed_spec: z
    .object({
      images: z.array(z.object({ hash: z.string().optional() })).optional(),
    })
    .optional(),
  object_story_spec: z
    .object({
      link_data: hashHolder
        .extend({ child_attachments: z.array(hashHolder).optional() })
        .optional(),
      photo_data: hashHolder.optional(),
    })
    .optional(),
});
const adSchema = z.object({
  id: z.string().regex(/^\d+$/),
  name: z.string(),
  account_id: z.string().optional(),
  creative: creativeSchema.optional(),
});
const adFields =
  "id,name,account_id,creative{thumbnail_url,image_hash,url_tags,asset_feed_spec,object_story_spec}";

/** An ad from the brand's Meta account, reduced to what creative linking needs. */
export interface MetaAd {
  readonly id: string;
  readonly name: string;
  readonly accountId: string | null;
  readonly thumbnailUrl: string | null;
  readonly imageHashes: readonly string[];
  readonly urlTags: string;
}

function toMetaAd(raw: unknown): MetaAd {
  const ad = adSchema.parse(raw);
  const creative = ad.creative;
  const story = creative?.object_story_spec;
  // Single image, carousel cards, photo posts and dynamic creative all carry hashes in different places.
  const hashes = [
    creative?.image_hash,
    story?.link_data?.image_hash,
    story?.photo_data?.image_hash,
    ...(story?.link_data?.child_attachments ?? []).map((c) => c.image_hash),
    ...(creative?.asset_feed_spec?.images ?? []).map((image) => image.hash),
  ].filter((hash): hash is string => Boolean(hash));
  return {
    id: ad.id,
    name: ad.name,
    accountId: ad.account_id ? `act_${ad.account_id}` : null,
    thumbnailUrl: creative?.thumbnail_url ?? null,
    imageHashes: [...new Set(hashes.map((hash) => hash.toLowerCase()))],
    urlTags: creative?.url_tags ?? "",
  };
}

/** Lists every ad of an ad account with its creative image hashes. */
export async function fetchAccountAds(
  token: string,
  accountId: string,
): Promise<MetaAd[]> {
  const rows = await allPages(
    `${accountId}/ads`,
    new URLSearchParams({ fields: adFields, limit: "200" }),
    token,
  );
  return rows.map(toMetaAd);
}

/** Reads one ad, used to check a manual link points inside the connected account. */
export async function fetchAd(token: string, adId: string): Promise<MetaAd> {
  if (!/^\d+$/.test(adId)) throw new MetaError(400, "Invalid Meta ad id.");
  return toMetaAd(
    await graphRequest(adId, new URLSearchParams({ fields: adFields }), token),
  );
}

const imageSchema = z.object({
  hash: z.string(),
  name: z.string().default(""),
});

/** Maps each image hash in the account to the file name it was uploaded with. */
export async function fetchAccountImageNames(
  token: string,
  accountId: string,
): Promise<Map<string, string>> {
  const rows = await allPages(
    `${accountId}/adimages`,
    new URLSearchParams({ fields: "hash,name", limit: "500" }),
    token,
  );
  return new Map(
    rows.map((raw) => {
      const image = imageSchema.parse(raw);
      return [image.hash.toLowerCase(), image.name];
    }),
  );
}

const actionSchema = z.array(
  z.object({ action_type: z.string(), value: z.string() }),
);
const insightSchema = z.object({
  ad_id: z.string(),
  ad_name: z.string(),
  date_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  account_currency: z.string(),
  spend: z.string().default("0"),
  impressions: z.string().default("0"),
  clicks: z.string().default("0"),
  actions: actionSchema.optional(),
  action_values: actionSchema.optional(),
  attribution_setting: z.string().optional(),
});

/** One ad's Meta-attributed results for one day. */
export interface AdInsightDay {
  readonly adId: string;
  readonly adName: string;
  readonly date: string;
  readonly currency: string;
  readonly spend: string;
  readonly impressions: number;
  readonly clicks: number;
  readonly purchases: string;
  readonly purchaseValue: string;
  readonly attributionSetting: string | null;
}

function purchaseActionValue(
  actions: z.infer<typeof actionSchema> | undefined,
) {
  for (const type of PURCHASE_ACTIONS) {
    const match = actions?.find((action) => action.action_type === type);
    if (match) return match.value;
  }
  return "0";
}

const RESULT_FIELDS = "spend,impressions,clicks,actions,action_values";

function adInsightRows(
  token: string,
  accountId: string,
  since: string,
  until: string,
  extra: Record<string, string>,
): Promise<unknown[]> {
  return allPages(
    `${accountId}/insights`,
    new URLSearchParams({
      level: "ad",
      time_increment: "1",
      time_range: JSON.stringify({ since, until }),
      limit: "500",
      ...extra,
    }),
    token,
  );
}

/** Daily ad-level insights for an account, using the account's own attribution setting. */
export async function fetchAdInsights(
  token: string,
  accountId: string,
  since: string,
  until: string,
): Promise<AdInsightDay[]> {
  const rows = await adInsightRows(token, accountId, since, until, {
    fields: `ad_id,ad_name,account_currency,attribution_setting,${RESULT_FIELDS}`,
  });
  return rows.map((raw) => {
    const row = insightSchema.parse(raw);
    return {
      adId: row.ad_id,
      adName: row.ad_name,
      date: row.date_start,
      currency: row.account_currency,
      spend: row.spend,
      impressions: Number(row.impressions),
      clicks: Number(row.clicks),
      purchases: purchaseActionValue(row.actions),
      purchaseValue: purchaseActionValue(row.action_values),
      attributionSetting: row.attribution_setting ?? null,
    };
  });
}

const imageInsightSchema = insightSchema
  .pick({
    ad_id: true,
    date_start: true,
    spend: true,
    impressions: true,
    clicks: true,
    actions: true,
    action_values: true,
  })
  .extend({ image_asset: z.object({ hash: z.string() }) });

/** One image's share of a multi-image ad's results for one day. */
export interface AdImageInsightDay {
  readonly adId: string;
  readonly imageHash: string;
  readonly date: string;
  readonly spend: string;
  readonly impressions: number;
  readonly clicks: number;
  readonly purchases: string;
  readonly purchaseValue: string;
}

/**
 * Per-image results inside multi-image ads (dynamic creative, 3-2-2, flexible format).
 * Meta only returns rows for ads that support the image_asset breakdown; single-image ads stay ad-level.
 */
export async function fetchAdImageInsights(
  token: string,
  accountId: string,
  since: string,
  until: string,
): Promise<AdImageInsightDay[]> {
  const rows = await adInsightRows(token, accountId, since, until, {
    fields: `ad_id,${RESULT_FIELDS}`,
    breakdowns: "image_asset",
  });
  return rows.map((raw) => {
    const row = imageInsightSchema.parse(raw);
    return {
      adId: row.ad_id,
      imageHash: row.image_asset.hash.toLowerCase(),
      date: row.date_start,
      spend: row.spend,
      impressions: Number(row.impressions),
      clicks: Number(row.clicks),
      purchases: purchaseActionValue(row.actions),
      purchaseValue: purchaseActionValue(row.action_values),
    };
  });
}
