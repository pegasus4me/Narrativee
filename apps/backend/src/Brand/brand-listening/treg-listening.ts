import { createHash } from "node:crypto";
import { z } from "zod";
import { normalizeProfileVideos } from "../../competitors/treg-social";
import { callTreg } from "../../treg/treg-call";
import type {
  ListenedPost,
  ListeningReader,
  RawMention,
} from "./brand-listening.types";

/** treg relays each provider's response unchanged; pinning one provider per source keeps one shape. */
const ENDPOINTS = {
  instagramPosts: "scrapecreators.instagram.user.posts",
  instagramComments: "scrapecreators.instagram.post.comments",
  tiktokPosts: "scrapecreators.x.v3-tiktok-profile-videos",
  tiktokComments: "scrapecreators.tiktok.video.comments",
  trustpilotReviews: "crawl4ai.trustpilot.business.reviews",
  redditSearch: "scrapecreators.reddit.search.posts",
} as const;
/** Each call costs about $0.002; the ceiling only stops a mispriced call. */
const MAX_COST_PER_CALL_USD = 0.01;
const MAX_TEXT_CHARS = 1500;
const MAX_CONTEXT_CHARS = 300;
const MILLISECONDS_PER_SECOND = 1000;
const REVIEWS_PER_READ = 20;

const count = z.number().nonnegative().catch(0);
const text = (value: string): string => value.trim().slice(0, MAX_TEXT_CHARS);
const fromSeconds = (seconds: number | undefined): string | null =>
  seconds ? new Date(seconds * MILLISECONDS_PER_SECOND).toISOString() : null;
// Some sources give no stable ID; the post and the words together identify the comment.
const digest = (...parts: string[]): string =>
  createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 32);

/** Keeps only rows that parse; a malformed row is dropped, never thrown. */
function rows<T>(list: readonly unknown[], schema: z.ZodType<T>): T[] {
  return list.flatMap((row) => {
    const parsed = schema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

function listAt(value: unknown, key: string): unknown[] {
  const parsed = z
    .object({ [key]: z.array(z.unknown()).nullish() })
    .safeParse(value);
  return (parsed.success ? parsed.data[key] : null) ?? [];
}

/** Reads an Instagram feed page (`items`). */
export function normalizeInstagramPosts(value: unknown): ListenedPost[] {
  return rows(
    listAt(value, "items"),
    z.object({
      code: z.string().regex(/^[A-Za-z0-9_-]{5,40}$/),
      taken_at: z.number().optional(),
      comment_count: count,
      caption: z.object({ text: z.string() }).nullish(),
    }),
  ).map((item) => ({
    url: `https://www.instagram.com/p/${item.code}/`,
    caption: item.caption?.text.slice(0, MAX_CONTEXT_CHARS) ?? "",
    comments: item.comment_count,
    publishedAt: fromSeconds(item.taken_at),
  }));
}

/** Reads an Instagram post's comments. */
export function normalizeInstagramComments(
  value: unknown,
  post: ListenedPost,
): RawMention[] {
  return rows(
    listAt(value, "comments"),
    z.object({
      id: z.string().min(1),
      text: z.string(),
      comment_like_count: count,
      created_at: z.string().nullish(),
    }),
  )
    .filter((comment) => comment.text.trim())
    .map((comment) => ({
      source: "instagram",
      externalId: comment.id,
      url: post.url,
      text: text(comment.text),
      rating: null,
      likes: comment.comment_like_count,
      context: post.caption || null,
      publishedAt: comment.created_at ?? null,
    }));
}

/** Reads a TikTok video's comments. */
export function normalizeTiktokComments(
  value: unknown,
  post: ListenedPost,
): RawMention[] {
  return rows(
    listAt(value, "comments"),
    z.object({
      cid: z.string().optional(),
      text: z.string(),
      digg_count: count,
      create_time: z.number().optional(),
    }),
  )
    .filter((comment) => comment.text.trim())
    .map((comment) => ({
      source: "tiktok",
      externalId: comment.cid ?? digest(post.url, comment.text),
      url: post.url,
      text: text(comment.text),
      rating: null,
      likes: comment.digg_count,
      context: post.caption || null,
      publishedAt: fromSeconds(comment.create_time),
    }));
}

/** The review's words once: Trustpilot titles are often the text's own opening, cut with an ellipsis. */
export function reviewText(title: string, body: string): string {
  const opening = title.trim().replace(/(…|\.\.\.)$/, "").trim();
  if (!opening) return body.trim();
  if (!body.trim() || body.trim().startsWith(opening)) return body.trim() || opening;
  return `${title.trim()}. ${body.trim()}`;
}

/** Reads a page of Trustpilot reviews (`rows`); the title leads the text, as on Trustpilot. */
export function normalizeTrustpilotReviews(value: unknown): RawMention[] {
  return rows(
    listAt(value, "rows"),
    z.object({
      review_id: z.string().min(1),
      url: z.string().url(),
      rating: z.number().int().min(1).max(5),
      title: z.string().catch(""),
      text: z.string().catch(""),
      likes: count,
      date: z.string().nullish(),
    }),
  )
    .filter((review) => review.title.trim() || review.text.trim())
    .map((review) => ({
      source: "trustpilot",
      externalId: review.review_id,
      url: review.url,
      text: text(reviewText(review.title, review.text)),
      rating: review.rating,
      likes: review.likes,
      context: null,
      publishedAt: review.date ?? null,
    }));
}

/** Reads a Reddit post search (`posts`); a post is its title and body. */
export function normalizeRedditPosts(value: unknown): RawMention[] {
  return rows(
    listAt(value, "posts"),
    z.object({
      id: z.string().min(1),
      url: z.string().url(),
      subreddit: z.string().catch(""),
      title: z.string(),
      selftext: z.string().catch(""),
      score: count,
      created_utc: z.number().optional(),
    }),
  ).map((post) => ({
    source: "reddit",
    externalId: post.id,
    url: post.url,
    text: text([post.title, post.selftext].filter(Boolean).join("\n")),
    rating: null,
    likes: post.score,
    context: post.subreddit ? `r/${post.subreddit}` : null,
    publishedAt: fromSeconds(post.created_utc),
  }));
}

/** A listening reader that goes through treg, or null when the server has no TREG_TOKEN. */
export function tregListeningReader(): ListeningReader | null {
  const token = process.env.TREG_TOKEN;
  if (!token) return null;
  const get = (endpoint: string, query: Record<string, string>) =>
    callTreg(token, endpoint, { query }, MAX_COST_PER_CALL_USD);
  return {
    instagramPosts: async (handle) =>
      normalizeInstagramPosts(await get(ENDPOINTS.instagramPosts, { handle })),
    instagramComments: async (post) =>
      normalizeInstagramComments(
        await get(ENDPOINTS.instagramComments, { url: post.url }),
        post,
      ),
    tiktokPosts: async (handle) =>
      normalizeProfileVideos(
        await get(ENDPOINTS.tiktokPosts, {
          handle,
          sort_by: "latest",
          trim: "true",
        }),
      ).map((video) => ({
        url: video.url,
        caption: video.caption.slice(0, MAX_CONTEXT_CHARS),
        comments: video.comments,
        publishedAt: video.postedAt,
      })),
    tiktokComments: async (post) =>
      normalizeTiktokComments(
        await get(ENDPOINTS.tiktokComments, { url: post.url }),
        post,
      ),
    trustpilotReviews: async (domain) =>
      normalizeTrustpilotReviews(
        await callTreg(
          token,
          ENDPOINTS.trustpilotReviews,
          { body: { domain, limit: REVIEWS_PER_READ } },
          MAX_COST_PER_CALL_USD,
        ),
      ),
    redditPosts: async (query) =>
      normalizeRedditPosts(
        await get(ENDPOINTS.redditSearch, {
          // Quoted, so Reddit matches the brand's name and not each of its words.
          query: `"${query}"`,
          sort: "relevance",
          timeframe: "month",
          trim: "true",
        }),
      ),
  };
}
