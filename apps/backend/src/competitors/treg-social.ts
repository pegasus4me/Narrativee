import { z } from "zod";
import type {
  SocialComment,
  SocialPost,
  SocialReader,
  TranscriptLine,
} from "./social-spying.types";

/** treg relays ScrapeCreators' responses unchanged; pinning one provider keeps a single response shape. */
const ENDPOINTS = {
  profileVideos: "scrapecreators.x.v3-tiktok-profile-videos",
  searchVideos: "scrapecreators.tiktok.search.videos",
  transcript: "scrapecreators.x.v1-tiktok-video-transcript",
  comments: "scrapecreators.tiktok.video.comments",
} as const;
/** Each endpoint costs one ScrapeCreators credit ($0.00188); the ceiling only stops a mispriced call. */
const MAX_COST_PER_CALL_USD = 0.01;
const CALL_TIMEOUT_MS = 45_000;
const MILLISECONDS_PER_SECOND = 1000;

const countSchema = z.number().nonnegative().catch(0);
const videoSchema = z.object({
  aweme_id: z.string().regex(/^\d{1,30}$/),
  desc: z.string().catch(""),
  create_time: z.number().optional(),
  url: z.string().optional(),
  is_ad: z.boolean().catch(false),
  author: z.object({ unique_id: z.string() }),
  statistics: z.object({
    play_count: countSchema,
    digg_count: countSchema,
    comment_count: countSchema,
    share_count: countSchema,
  }),
  video: z.object({ duration: z.number().optional() }).optional(),
});

/** Keeps the fields the agent reads; rows TikTok returned malformed are dropped, not thrown. */
function toPosts(rows: readonly unknown[]): SocialPost[] {
  return rows.flatMap((row) => {
    const parsed = videoSchema.safeParse(row);
    if (!parsed.success) return [];
    const video = parsed.data;
    return [
      {
        postId: video.aweme_id,
        url:
          video.url ??
          `https://www.tiktok.com/@${video.author.unique_id}/video/${video.aweme_id}`,
        author: video.author.unique_id,
        caption: video.desc,
        postedAt: video.create_time
          ? new Date(video.create_time * MILLISECONDS_PER_SECOND).toISOString()
          : null,
        durationSeconds: video.video?.duration
          ? Math.round(video.video.duration / MILLISECONDS_PER_SECOND)
          : null,
        isAd: video.is_ad,
        views: video.statistics.play_count,
        likes: video.statistics.digg_count,
        comments: video.statistics.comment_count,
        shares: video.statistics.share_count,
      },
    ];
  });
}

/** Reads a profile's video list (`aweme_list`). */
export function normalizeProfileVideos(value: unknown): SocialPost[] {
  return toPosts(
    z.object({ aweme_list: z.array(z.unknown()).catch([]) }).parse(value)
      .aweme_list,
  );
}

/** Reads a keyword search; trimmed rows are videos, untrimmed rows wrap them in `aweme_info`. */
export function normalizeSearchVideos(value: unknown): SocialPost[] {
  const rows = z
    .object({ search_item_list: z.array(z.unknown()).catch([]) })
    .parse(value).search_item_list;
  return toPosts(
    rows.map((row) =>
      row && typeof row === "object" && "aweme_info" in row
        ? row.aweme_info
        : row,
    ),
  );
}

/** Reads a transcript's timed lines; a post without speech has none. */
export function normalizeTranscript(value: unknown): TranscriptLine[] {
  const parsed = z
    .object({
      transcript_with_timestamp: z
        .array(z.object({ start: z.number(), text: z.string() }))
        .nullish(),
    })
    .safeParse(value);
  return (parsed.success ? (parsed.data.transcript_with_timestamp ?? []) : [])
    .map(({ start, text }) => ({ startSeconds: start, text: text.trim() }))
    .filter(({ text }) => text.length > 0);
}

/** Reads a comment page's text and likes. */
export function normalizeComments(value: unknown): SocialComment[] {
  const parsed = z
    .object({
      comments: z
        .array(z.object({ text: z.string(), digg_count: countSchema }))
        .nullish(),
    })
    .safeParse(value);
  return (parsed.success ? (parsed.data.comments ?? []) : [])
    .map(({ text, digg_count }) => ({ text: text.trim(), likes: digg_count }))
    .filter(({ text }) => text.length > 0);
}

/** Calls one treg catalog endpoint with the server's token and returns the provider's JSON. */
async function callTreg(
  token: string,
  endpointId: string,
  query: Record<string, string>,
): Promise<unknown> {
  const url = new URL(`https://treg.to/call/${endpointId}`);
  for (const [key, value] of Object.entries(query))
    url.searchParams.set(key, value);
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    headers: {
      "X-Treg-Token": token,
      "X-Treg-Route-Max-Cost": String(MAX_COST_PER_CALL_USD),
    },
  });
  if (!response.ok)
    throw new Error(`${endpointId} failed (HTTP ${response.status}).`);
  return response.json();
}

/** A TikTok reader that goes through treg, or null when the server has no TREG_TOKEN. */
export function tregSocialReader(): SocialReader | null {
  const token = process.env.TREG_TOKEN;
  if (!token) return null;
  return {
    profileVideos: async (handle) =>
      normalizeProfileVideos(
        await callTreg(token, ENDPOINTS.profileVideos, {
          handle,
          sort_by: "popular",
          trim: "true",
        }),
      ),
    searchVideos: async (query) =>
      normalizeSearchVideos(
        await callTreg(token, ENDPOINTS.searchVideos, {
          query,
          date_posted: "this-week",
          trim: "true",
        }),
      ),
    transcript: async (url) =>
      normalizeTranscript(
        await callTreg(token, ENDPOINTS.transcript, { url }),
      ),
    comments: async (url) =>
      normalizeComments(await callTreg(token, ENDPOINTS.comments, { url })),
  };
}
