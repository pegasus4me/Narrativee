import { z } from "zod";
import { searchMetaAds } from "./meta-ads.service";
import { AdReferenceError, type AdReference } from "./ad-references.types";
export { AdReferenceError, type AdReference } from "./ad-references.types";

const MAX_COUNTRIES = 25;

export function metaMediaUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !["fbcdn.net", "fbsbx.com"].some(
        (domain) =>
          url.hostname === domain || url.hostname.endsWith(`.${domain}`),
      )
    )
      return null;
    return url.toString();
  } catch {
    return null;
  }
}

const mediaSchema = z.object({
  original_image_url: z.string().nullish(),
  resized_image_url: z.string().nullish(),
  video_preview_image_url: z.string().nullish(),
  video_hd_url: z.string().nullish(),
  video_sd_url: z.string().nullish(),
});
const cardSchema = mediaSchema.extend({ body: z.string().nullish() });
const adSchema = z.object({
  ad_archive_id: z.string().regex(/^\d+$/),
  page_id: z.string().regex(/^\d+$/).nullish(),
  page_name: z.string().nullish(),
  is_active: z.boolean().optional(),
  start_date_string: z.string().nullish(),
  end_date_string: z.string().nullish(),
  publisher_platform: z.array(z.string()).nullish(),
  snapshot: z
    .object({
      body: z.object({ text: z.string().nullish() }).nullish(),
      images: z.array(mediaSchema).nullish(),
      videos: z.array(mediaSchema).nullish(),
      cards: z.array(cardSchema).nullish(),
    })
    .nullish(),
});
const resultsSchema = z.object({
  success: z.literal(true),
  searchResults: z.array(z.unknown()),
  cursor: z.string().nullish(),
});
const companyResultsSchema = z.object({
  success: z.literal(true),
  results: z.array(z.unknown()),
  cursor: z.string().nullish(),
});
// Catalog ads carry a "{{product.brand}}" placeholder as body; their real copy is on the cards.
const TEMPLATE_TEXT = /\{\{[^}]*\}\}/;

/** Maps one ScrapeCreators ad to the shared contract, or null when it is unreadable. */
function normalizeScrapeCreatorsAd(raw: unknown): AdReference | null {
  const parsed = adSchema.safeParse(raw);
  if (!parsed.success) return null;
  const ad = parsed.data;
  const cards = ad.snapshot?.cards ?? [];
  const media = [
    ...(ad.snapshot?.images ?? []),
    ...cards,
    ...(ad.snapshot?.videos ?? []),
  ];
  const firstUrl = (fields: Array<keyof z.infer<typeof mediaSchema>>) =>
    media
      .flatMap((item) => fields.map((field) => metaMediaUrl(item[field])))
      .find((url) => url !== null) ?? null;
  const body = ad.snapshot?.body?.text ?? "";
  const text = TEMPLATE_TEXT.test(body)
    ? (cards.find((card) => card.body)?.body ?? "")
    : body;
  return {
    id: ad.ad_archive_id,
    advertiser: ad.page_name || "Advertiser",
    pageId: ad.page_id ?? null,
    text: text.slice(0, 4000),
    imageUrl: firstUrl([
      "original_image_url",
      "resized_image_url",
      "video_preview_image_url",
    ]),
    videoUrl: firstUrl(["video_hd_url", "video_sd_url"]),
    sourceUrl: `https://www.facebook.com/ads/library/?id=${ad.ad_archive_id}`,
    active: ad.is_active ?? false,
    startedAt: ad.start_date_string ?? null,
    endedAt: ad.end_date_string ?? null,
    platforms: (ad.publisher_platform ?? []).map((platform) =>
      platform.toUpperCase(),
    ),
  };
}

const uniqueAds = (raw: readonly unknown[]): AdReference[] => {
  const items = raw.flatMap((item) => normalizeScrapeCreatorsAd(item) ?? []);
  return [...new Map(items.map((item) => [item.id, item])).values()];
};

export function normalizeAdSearch(value: unknown) {
  const data = resultsSchema.parse(value);
  return { items: uniqueAds(data.searchResults), cursor: data.cursor || null };
}

/** Normalizes a ScrapeCreators company-ads response (one advertiser's page). */
export function normalizeCompanyAds(value: unknown): AdReference[] {
  return uniqueAds(companyResultsSchema.parse(value).results);
}

/**
 * Reads one Meta page's active ads through ScrapeCreators, which, unlike Meta's own API,
 * also covers ads shown outside the EU.
 * shortcut: first result page only (about 30 ads); follow the cursor if prolific advertisers' launches go missing.
 */
export async function searchCompanyAds(
  pageId: string,
  apiKey: string,
): Promise<AdReference[]> {
  return (await searchCompanyAdsPage(pageId, apiKey)).items;
}

/** One result page of a Meta page's active ads, with the cursor to the next page when there is one. */
export async function searchCompanyAdsPage(
  pageId: string,
  apiKey: string,
  options: { readonly country?: string; readonly cursor?: string } = {},
): Promise<{ items: AdReference[]; cursor: string | null }> {
  const url = new URL(
    "https://api.scrapecreators.com/v1/facebook/adLibrary/company/ads",
  );
  url.search = new URLSearchParams({
    pageId,
    country: options.country ?? "ALL",
    status: "ACTIVE",
    ...(options.cursor ? { cursor: options.cursor } : {}),
  }).toString();
  const response = await fetch(url, {
    headers: { "x-api-key": apiKey },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new AdReferenceError(
      response.status === 429 ? 429 : 502,
      `The ad library could not read page ${pageId} (HTTP ${response.status}).`,
    );
  try {
    const data = companyResultsSchema.parse(await response.json());
    return { items: uniqueAds(data.results), cursor: data.cursor || null };
  } catch {
    throw new AdReferenceError(
      502,
      "The ad library returned an unreadable result. Please retry.",
    );
  }
}

export const adSearchSchema = z
  .object({
    query: z.string().trim().min(2).max(100),
    country: z
      .string()
      .regex(/^(ALL|[A-Z]{2})$/)
      .default("ALL"),
    /** Several countries at once; replaces country on Meta's own API. */
    countries: z
      .array(z.string().regex(/^(ALL|[A-Z]{2})$/))
      .max(MAX_COUNTRIES)
      .optional(),
    cursor: z.string().max(20000).optional(),
    mediaType: z.enum(["ALL", "IMAGE", "VIDEO", "MEME", "NONE"]).default("ALL"),
    publisherPlatforms: z
      .array(
        z.enum([
          "FACEBOOK",
          "INSTAGRAM",
          "AUDIENCE_NETWORK",
          "MESSENGER",
          "WHATSAPP",
          "OCULUS",
          "THREADS",
          "STREAMING_SERVICES",
        ]),
      )
      .max(8)
      .default([]),
    languages: z
      .array(z.string().regex(/^[a-z]{2,3}$/))
      .max(5)
      .default([]),
    dateMin: z.iso.date().optional(),
    dateMax: z.iso.date().optional(),
    exactPhrase: z.boolean().default(false),
    pageIds: z.array(z.string().regex(/^\d+$/)).max(10).optional(),
  })
  .refine(
    ({ dateMin, dateMax }) => !dateMin || !dateMax || dateMin <= dateMax,
    { path: ["dateMax"], message: "End date must be on or after start date" },
  );
export type AdSearchInput = z.infer<typeof adSearchSchema>;
type SearchInput = AdSearchInput;
const cachedSearches = new Map<
  string,
  { expires: number; result: ReturnType<typeof normalizeAdSearch> }
>();

// Provider-specific retrieval stays here; callers consume the normalized contract.
export async function searchAdReferences(
  rawInput: z.input<typeof adSearchSchema>,
) {
  const input: SearchInput = adSearchSchema.parse(rawInput);
  const token = process.env.META_ACCESS_TOKEN || process.env.META_ACCEESS_TOKEN;
  const key = process.env.SCRAPECREATORS_API_KEY || "";
  if (
    !token &&
    (input.mediaType !== "ALL" ||
      input.publisherPlatforms.length > 0 ||
      input.languages.length > 0 ||
      input.dateMin ||
      input.dateMax ||
      input.exactPhrase)
  )
    throw new AdReferenceError(
      503,
      "Advanced filters require Meta Ad Library API access.",
    );
  if (!token && !key)
    throw new AdReferenceError(
      503,
      "The ad library is temporarily unavailable.",
    );
  const cacheKey = JSON.stringify([token ? "meta" : "scrapecreators", input]);
  const cached = cachedSearches.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.result;
  if (token) {
    const result = await searchMetaAds(input, token);
    if (cachedSearches.size >= 50)
      cachedSearches.delete(cachedSearches.keys().next().value!);
    cachedSearches.set(cacheKey, { result, expires: Date.now() + 300000 });
    return result;
  }
  const response = await fetch(
    "https://api.scrapecreators.com/v1/facebook/adLibrary/search/ads",
    {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: input.query,
        country: input.country,
        ...(input.cursor ? { cursor: input.cursor } : {}),
        status: "ACTIVE",
        media_type: input.mediaType,
        sort_by: "relevancy_monthly_grouped",
      }),
      signal: AbortSignal.timeout(30000),
    },
  );
  if (!response.ok)
    throw new AdReferenceError(
      response.status === 429 ? 429 : 502,
      "The ad library could not complete your search. Please retry shortly.",
    );
  let result: ReturnType<typeof normalizeAdSearch>;
  try {
    result = normalizeAdSearch(await response.json());
  } catch {
    throw new AdReferenceError(
      502,
      "The ad library returned an unreadable result. Please retry.",
    );
  }
  if (cachedSearches.size >= 50)
    cachedSearches.delete(cachedSearches.keys().next().value!);
  cachedSearches.set(cacheKey, { result, expires: Date.now() + 300000 });
  return result;
}
