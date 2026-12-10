import { z } from "zod";
import { callTreg, type TregRequest } from "../treg/treg-call";
import type {
  ProductResearchReader,
  VoiceQuote,
  VoiceSource,
  VoiceThread,
} from "./product-research.types";

/** treg relays each provider's response unchanged; pinning one provider per call keeps one shape. */
const ENDPOINTS = {
  trustpilotReviews: "crawl4ai.trustpilot.business.reviews",
  amazonSearch: "dataforseo.x.merchant-amazon-products-live-advanced",
  amazonReviews: "crawl4ai.amazon.product.reviews",
  redditSearch: "scrapecreators.reddit.search.posts",
  redditComments: "scrapecreators.x.v1-reddit-post-comments",
  tiktokSearch: "tikhub.tiktok.search.videos",
  tiktokComments: "crawl4ai.tiktok.video.comments",
} as const;
/** The dearest call (an Amazon search) costs about $0.0135; the ceiling only stops a mispriced call. */
const MAX_COST_PER_CALL_USD = 0.03;
const MAX_TEXT_CHARS = 600;
const MAX_WHERE_CHARS = 80;
const REVIEWS_PER_PRODUCT = 40;
const REVIEWS_PER_COMPANY = 40;
const COMMENTS_PER_VIDEO = 60;
const SEARCH_RESULTS = 20;
// The US marketplace: the only one Amazon reviews are read from.
const AMAZON_US_LOCATION = 2840;

const count = z.number().nonnegative().catch(0);
const clean = (text: string): string =>
  text.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_CHARS);
const label = (source: string, name: string): string =>
  `${source} · ${clean(name)}`.slice(0, MAX_WHERE_CHARS);

/** Keeps only rows that parse; a malformed row is dropped, never thrown. */
function rows<T>(list: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((row) => {
    const parsed = schema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Some providers wrap their rows in `data`; both shapes are read. */
function field(value: unknown, ...path: string[]): unknown {
  let current: unknown = value;
  for (const key of path) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

const crawlRows = (value: unknown): unknown =>
  field(value, "data", "rows") ?? field(value, "rows");

function quote(
  source: VoiceSource,
  where: string,
  text: string,
  url: string,
  rating: number | null = null,
  likes = 0,
): VoiceQuote {
  // The subject is set by the caller, who knows whose product this is.
  return {
    source,
    where,
    about: "category",
    text: clean(text),
    rating,
    likes,
    url,
  };
}

/** Trustpilot reviews of one company, its title leading the text as on Trustpilot. */
export function normalizeTrustpilot(
  value: unknown,
  domain: string,
): VoiceQuote[] {
  return rows(
    crawlRows(value),
    z.object({
      url: z.string().url(),
      rating: z.number().int().min(1).max(5),
      title: z.string().catch(""),
      text: z.string().catch(""),
      likes: count,
    }),
  ).map((review) =>
    quote(
      "trustpilot",
      label("Trustpilot", domain),
      review.text.startsWith(review.title.replace(/…$/, ""))
        ? review.text
        : `${review.title}. ${review.text}`,
      review.url,
      review.rating,
      review.likes,
    ),
  );
}

/** Products an Amazon search returns, busiest by review count first. */
export function normalizeAmazonProducts(value: unknown): VoiceThread[] {
  const tasks = rows(
    field(value, "tasks"),
    z.object({ result: z.array(z.unknown()).nullish() }),
  );
  const items = tasks.flatMap(({ result }) =>
    (result ?? []).flatMap((page) => {
      const list = field(page, "items");
      return Array.isArray(list) ? list : [];
    }),
  );
  return rows(
    items,
    z.object({
      data_asin: z.string().regex(/^[A-Z0-9]{10}$/),
      title: z.string().min(1),
      rating: z.object({ votes_count: count }).nullish(),
    }),
  ).map((item) => ({
    where: label("Amazon", item.title),
    url: `https://www.amazon.com/dp/${item.data_asin}`,
    ref: item.data_asin,
    weight: item.rating?.votes_count ?? 0,
  }));
}

/** One Amazon product's reviews. */
export function normalizeAmazonReviews(
  value: unknown,
  product: VoiceThread,
): VoiceQuote[] {
  return rows(
    crawlRows(value),
    z.object({
      rating: z.number().min(1).max(5),
      title: z.string().catch(""),
      text: z.string().catch(""),
      helpful_votes: count,
    }),
  ).map((review) =>
    quote(
      "amazon",
      product.where,
      review.text.startsWith(review.title)
        ? review.text
        : `${review.title}. ${review.text}`,
      product.url,
      review.rating,
      review.helpful_votes,
    ),
  );
}

/** Reddit threads a search returns, busiest by comment count first. */
export function normalizeRedditThreads(value: unknown): VoiceThread[] {
  return rows(
    field(value, "posts"),
    z.object({
      url: z.string().url(),
      subreddit: z.string().catch(""),
      title: z.string().min(1),
      num_comments: count,
    }),
  ).map((post) => ({
    where: label(`r/${post.subreddit}`, post.title),
    url: post.url,
    ref: post.url,
    weight: post.num_comments,
  }));
}

const redditComment = z.object({
  body: z.string(),
  score: count,
  url: z.string().url(),
  replies: z.object({ items: z.array(z.unknown()).catch([]) }).nullish(),
});

/** A Reddit thread's opening post and its comments, one level of replies included. */
export function normalizeRedditComments(
  value: unknown,
  thread: VoiceThread,
): VoiceQuote[] {
  const post = z
    .object({ title: z.string(), selftext: z.string().catch("") })
    .safeParse(field(value, "post"));
  const opening =
    post.success && post.data.selftext.trim()
      ? [
          quote(
            "reddit",
            thread.where,
            `${post.data.title}. ${post.data.selftext}`,
            thread.url,
          ),
        ]
      : [];
  const comments = rows(field(value, "comments"), redditComment).flatMap(
    (comment) => [
      comment,
      ...rows(comment.replies?.items ?? [], redditComment),
    ],
  );
  return [
    ...opening,
    ...comments
      .filter(({ body }) => body !== "[deleted]" && body !== "[removed]")
      .map((comment) =>
        quote(
          "reddit",
          thread.where,
          comment.body,
          comment.url,
          null,
          comment.score,
        ),
      ),
  ];
}

const tiktokVideo = z.object({
  aweme_id: z.string().regex(/^\d+$/),
  desc: z.string().catch(""),
  statistics: z.object({ comment_count: count }).catch({ comment_count: 0 }),
  author: z.object({ unique_id: z.string().min(1) }),
});

/** TikTok videos a search returns, busiest by comment count first. */
export function normalizeTiktokVideos(value: unknown): VoiceThread[] {
  const searchItems = field(value, "data", "search_item_list");
  const list =
    Array.isArray(searchItems) && searchItems.length
      ? searchItems.map((item) => field(item, "aweme_info"))
      : field(value, "data", "aweme_list");
  return rows(list, tiktokVideo).map((video) => ({
    where: label(`TikTok @${video.author.unique_id}`, video.desc || "video"),
    url: `https://www.tiktok.com/@${video.author.unique_id}/video/${video.aweme_id}`,
    ref: video.aweme_id,
    weight: video.statistics.comment_count,
  }));
}

/** One TikTok video's comments. */
export function normalizeTiktokComments(
  value: unknown,
  video: VoiceThread,
): VoiceQuote[] {
  return rows(
    crawlRows(value),
    z.object({ text: z.string(), likes: count }),
  ).map((comment) =>
    quote("tiktok", video.where, comment.text, video.url, null, comment.likes),
  );
}

/** A product research reader that goes through treg, or null when the server has no TREG_TOKEN. */
export function tregProductResearchReader(): ProductResearchReader | null {
  const token = process.env.TREG_TOKEN;
  if (!token) return null;
  const call = (endpoint: string, request: TregRequest) =>
    callTreg(token, endpoint, request, MAX_COST_PER_CALL_USD);
  return {
    trustpilotReviews: async (domain) =>
      normalizeTrustpilot(
        await call(ENDPOINTS.trustpilotReviews, {
          body: { domain, limit: REVIEWS_PER_COMPANY },
        }),
        domain,
      ),
    amazonProducts: async (query) =>
      normalizeAmazonProducts(
        await call(ENDPOINTS.amazonSearch, {
          body: [
            {
              keyword: query,
              location_code: AMAZON_US_LOCATION,
              language_code: "en_US",
              depth: SEARCH_RESULTS,
            },
          ],
        }),
      ),
    amazonReviews: async (product) =>
      normalizeAmazonReviews(
        await call(ENDPOINTS.amazonReviews, {
          body: { product: product.ref, limit: REVIEWS_PER_PRODUCT },
        }),
        product,
      ),
    redditThreads: async (query) =>
      normalizeRedditThreads(
        await call(ENDPOINTS.redditSearch, { query: { query } }),
      ),
    redditComments: async (thread) =>
      normalizeRedditComments(
        await call(ENDPOINTS.redditComments, { query: { url: thread.ref } }),
        thread,
      ),
    tiktokVideos: async (query) =>
      normalizeTiktokVideos(
        await call(ENDPOINTS.tiktokSearch, {
          query: { keyword: query, count: String(SEARCH_RESULTS) },
        }),
      ),
    tiktokComments: async (video) =>
      normalizeTiktokComments(
        await call(ENDPOINTS.tiktokComments, {
          body: { post: video.ref, limit: COMMENTS_PER_VIDEO },
        }),
        video,
      ),
  };
}
