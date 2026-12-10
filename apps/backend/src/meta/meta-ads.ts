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
const texts = z.array(z.object({ text: z.string().optional() })).optional();
const creativeSchema = z.object({
  thumbnail_url: z.string().optional(),
  image_hash: z.string().optional(),
  url_tags: z.string().optional(),
  body: z.string().optional(),
  title: z.string().optional(),
  object_type: z.string().optional(),
  asset_feed_spec: z
    .object({
      images: z.array(z.object({ hash: z.string().optional() })).optional(),
      videos: z.array(z.unknown()).optional(),
      bodies: texts,
      titles: texts,
    })
    .optional(),
  object_story_spec: z
    .object({
      link_data: hashHolder
        .extend({
          child_attachments: z.array(hashHolder).optional(),
          message: z.string().optional(),
          name: z.string().optional(),
        })
        .optional(),
      photo_data: hashHolder.optional(),
      video_data: z
        .object({
          message: z.string().optional(),
          title: z.string().optional(),
        })
        .optional(),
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
  "id,name,account_id,creative{thumbnail_url,image_hash,url_tags,body,title,object_type,asset_feed_spec,object_story_spec}";

/** How an ad is built; dynamic creative with any video counts as video. */
export type AdFormat = "image" | "video" | "carousel";

/** An ad from the brand's Meta account: what creative linking and the strategist need. */
export interface MetaAd {
  readonly id: string;
  readonly name: string;
  readonly accountId: string | null;
  readonly thumbnailUrl: string | null;
  readonly imageHashes: readonly string[];
  readonly urlTags: string;
  readonly format: AdFormat;
  /** Primary text; for dynamic creative, its first variant. */
  readonly body: string;
  readonly headline: string;
}

function adFormat(creative: z.infer<typeof creativeSchema> | undefined) {
  const story = creative?.object_story_spec;
  if (
    creative?.object_type === "VIDEO" ||
    story?.video_data ||
    creative?.asset_feed_spec?.videos?.length
  )
    return "video";
  return (story?.link_data?.child_attachments?.length ?? 0) > 1
    ? "carousel"
    : "image";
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
    format: adFormat(creative),
    body:
      creative?.body ??
      story?.link_data?.message ??
      story?.video_data?.message ??
      creative?.asset_feed_spec?.bodies?.[0]?.text ??
      "",
    headline:
      creative?.title ??
      story?.link_data?.name ??
      story?.video_data?.title ??
      creative?.asset_feed_spec?.titles?.[0]?.text ??
      "",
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

// Meta answers at most 50 ids in one request.
const IDS_PER_REQUEST = 50;

/** Reads the named ads, 50 per request; an ad Meta no longer returns is left out. */
export async function fetchAdsByIds(
  token: string,
  adIds: readonly string[],
): Promise<MetaAd[]> {
  const ads: MetaAd[] = [];
  for (let start = 0; start < adIds.length; start += IDS_PER_REQUEST) {
    const ids = adIds.slice(start, start + IDS_PER_REQUEST);
    if (ids.some((id) => !/^\d+$/.test(id)))
      throw new MetaError(400, "Invalid Meta ad id.");
    const result = z
      .record(z.string(), z.unknown())
      .parse(
        await graphRequest(
          "",
          new URLSearchParams({ ids: ids.join(","), fields: adFields }),
          token,
        ),
      );
    ads.push(...Object.values(result).map(toMetaAd));
  }
  return ads;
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
// Meta's 3-second video play: the hook rate's numerator.
const VIDEO_VIEW_ACTION = "video_view";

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

const totalSchema = insightSchema
  .pick({
    ad_id: true,
    account_currency: true,
    spend: true,
    impressions: true,
    actions: true,
    action_values: true,
  })
  .extend({ inline_link_clicks: z.string().default("0") });

/** One ad's results added up over a period. */
export interface AdTotal {
  readonly adId: string;
  readonly currency: string;
  readonly spend: number;
  readonly impressions: number;
  readonly linkClicks: number;
  /** 3-second plays; zero for an image ad. */
  readonly videoViews: number;
  readonly purchases: number;
  readonly purchaseValue: number;
}

/**
 * Each ad's results over a period, one row per ad that spent, using the account's attribution setting.
 * shortcut: one synchronous insights request; switch to an async report job if large accounts time out.
 */
export async function fetchAdTotals(
  token: string,
  accountId: string,
  since: string,
  until: string,
): Promise<AdTotal[]> {
  const rows = await allPages(
    `${accountId}/insights`,
    new URLSearchParams({
      level: "ad",
      time_range: JSON.stringify({ since, until }),
      fields: `ad_id,account_currency,inline_link_clicks,${RESULT_FIELDS}`,
      limit: "500",
    }),
    token,
  );
  return rows.map((raw) => {
    const row = totalSchema.parse(raw);
    return {
      adId: row.ad_id,
      currency: row.account_currency,
      spend: Number(row.spend),
      impressions: Number(row.impressions),
      linkClicks: Number(row.inline_link_clicks),
      videoViews: Number(
        row.actions?.find(
          ({ action_type }) => action_type === VIDEO_VIEW_ACTION,
        )?.value ?? 0,
      ),
      purchases: Number(purchaseActionValue(row.actions)),
      purchaseValue: Number(purchaseActionValue(row.action_values)),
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
