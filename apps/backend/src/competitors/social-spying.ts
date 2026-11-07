import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../auth/auth";
import { brandCompetitor, socialFind } from "../auth/schema/schema";
import { listCompetitors } from "./competitor.store";
import type {
  SocialComment,
  SocialInsight,
  SocialPost,
  SocialReader,
  SocialSource,
  TranscriptLine,
} from "./social-spying.types";

/** A competitor's most-watched posts rarely change; two keep each run's reads cheap. */
const MAX_POSTS_PER_COMPETITOR = 2;
const MAX_CATEGORY_POSTS = 3;
/** Each new post costs a transcript, a comment page and one model call, so a run decodes at most this many. */
const MAX_NEW_POSTS_PER_RUN = 6;
const MAX_LISTED_FINDS = 100;
/** The finds a research run reads: recent enough to be current, few enough to fit the brief. */
const MAX_INSIGHTS_FOR_ANGLES = 12;

/** A post picked for decoding, with where it was found. */
export interface SocialCandidate {
  readonly post: SocialPost;
  readonly source: SocialSource;
}

/** Turns one post's transcript and comments into an insight. */
export type DecodeSocialPost = (input: {
  readonly post: SocialPost;
  readonly transcript: readonly TranscriptLine[];
  readonly comments: readonly SocialComment[];
}) => Promise<SocialInsight>;

/** What one social-spying pass needs: a TikTok reader, a decoder and the brand's category search. */
export interface SocialSpyingDependencies {
  readonly reader: SocialReader;
  readonly decode: DecodeSocialPost;
  readonly categoryQuery: () => Promise<string>;
}

/** What one pass over a brand did; `calls` counts paid provider reads. */
export interface SocialSpyingResult {
  readonly read: number;
  readonly added: number;
  readonly failed: number;
  readonly calls: number;
}

/** The most-watched posts first; views are the one signal every post carries. */
export function mostViewed(
  posts: readonly SocialPost[],
  limit: number,
): SocialPost[] {
  return [...posts]
    .filter(({ views }) => views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

/** Collects candidate posts; a failing account or search is counted, not thrown. */
async function collectCandidates(
  brandId: string,
  dependencies: SocialSpyingDependencies,
): Promise<{ candidates: SocialCandidate[]; failed: number; calls: number }> {
  const candidates: SocialCandidate[] = [];
  let failed = 0;
  let calls = 0;
  for (const { id, tiktokHandle } of await listCompetitors(brandId)) {
    if (!tiktokHandle) continue;
    calls++;
    try {
      for (const post of mostViewed(
        await dependencies.reader.profileVideos(tiktokHandle),
        MAX_POSTS_PER_COMPETITOR,
      ))
        candidates.push({ post, source: { kind: "competitor", competitorId: id } });
    } catch (error) {
      failed++;
      console.error("TikTok account could not be read", tiktokHandle, error);
    }
  }
  try {
    const query = await dependencies.categoryQuery();
    calls++;
    for (const post of mostViewed(
      await dependencies.reader.searchVideos(query),
      MAX_CATEGORY_POSTS,
    ))
      candidates.push({ post, source: { kind: "category" } });
  } catch (error) {
    failed++;
    console.error("Category posts could not be read", brandId, error);
  }
  return { candidates, failed, calls };
}

/** Candidates not stored for the brand yet, one per post, competitor finds first. */
async function unseenCandidates(
  brandId: string,
  candidates: readonly SocialCandidate[],
): Promise<SocialCandidate[]> {
  const unique = candidates.filter(
    ({ post }, index) =>
      candidates.findIndex((other) => other.post.postId === post.postId) ===
      index,
  );
  if (!unique.length) return [];
  const stored = await db
    .select({ postId: socialFind.postId })
    .from(socialFind)
    .where(
      and(
        eq(socialFind.brandId, brandId),
        eq(socialFind.platform, "tiktok"),
        inArray(
          socialFind.postId,
          unique.map(({ post }) => post.postId),
        ),
      ),
    );
  const seen = new Set(stored.map(({ postId }) => postId));
  return unique.filter(({ post }) => !seen.has(post.postId));
}

/** Reads a post's transcript and comments; a missing one leaves the other usable. */
async function readConversation(
  reader: SocialReader,
  post: SocialPost,
): Promise<{ transcript: TranscriptLine[]; comments: SocialComment[] }> {
  const [transcript, comments] = await Promise.all([
    reader.transcript(post.url).catch(() => []),
    post.comments > 0 ? reader.comments(post.url).catch(() => []) : [],
  ]);
  return { transcript, comments };
}

/**
 * Finds the brand's competitors' and category's most-watched TikToks, decodes the ones never
 * seen before and stores them. Stored posts are skipped before any paid transcript or comment read.
 */
export async function spyOnSocial(
  brandId: string,
  dependencies: SocialSpyingDependencies,
): Promise<SocialSpyingResult> {
  const collected = await collectCandidates(brandId, dependencies);
  let { failed, calls } = collected;
  let added = 0;
  const fresh = (await unseenCandidates(brandId, collected.candidates)).slice(
    0,
    MAX_NEW_POSTS_PER_RUN,
  );
  for (const { post, source } of fresh) {
    const conversation = await readConversation(dependencies.reader, post);
    calls += post.comments > 0 ? 2 : 1;
    try {
      const insight = await dependencies.decode({ post, ...conversation });
      const saved = await db
        .insert(socialFind)
        .values({
          brandId,
          competitorId: source.kind === "competitor" ? source.competitorId : null,
          platform: "tiktok",
          postId: post.postId,
          source: source.kind,
          post,
          insight,
        })
        .onConflictDoNothing()
        .returning({ id: socialFind.id });
      added += saved.length;
    } catch (error) {
      failed++;
      console.error("Social post could not be decoded", post.url, error);
    }
  }
  return { read: collected.candidates.length, added, failed, calls };
}

/** A stored social find as the API lists it. */
export interface SocialFindRow {
  readonly id: string;
  readonly source: "competitor" | "category";
  readonly competitorName: string | null;
  readonly post: SocialPost;
  readonly insight: SocialInsight;
  readonly firstSeenAt: Date;
}

/** The brand's most recently found social posts, newest first. */
export async function listSocialFinds(
  brandId: string,
  limit = MAX_LISTED_FINDS,
): Promise<SocialFindRow[]> {
  return db
    .select({
      id: socialFind.id,
      source: socialFind.source,
      competitorName: brandCompetitor.name,
      post: socialFind.post,
      insight: socialFind.insight,
      firstSeenAt: socialFind.firstSeenAt,
    })
    .from(socialFind)
    .leftJoin(brandCompetitor, eq(socialFind.competitorId, brandCompetitor.id))
    .where(eq(socialFind.brandId, brandId))
    .orderBy(desc(socialFind.firstSeenAt), desc(socialFind.id))
    .limit(limit);
}

/** A decoded post in the short form a research run's creative brief carries. */
export interface SocialInsightBrief extends SocialInsight {
  readonly url: string;
  readonly foundOn: string;
  readonly views: number;
  readonly isAd: boolean;
}

/** The brand's recent decoded posts, so angles can borrow real hooks and real buyer words. */
export async function loadSocialInsights(
  brandId: string,
): Promise<SocialInsightBrief[]> {
  return (await listSocialFinds(brandId, MAX_INSIGHTS_FOR_ANGLES)).map(
    ({ competitorName, post, insight }) => ({
      ...insight,
      url: post.url,
      foundOn: competitorName ?? `@${post.author} (category search)`,
      views: post.views,
      isAd: post.isAd,
    }),
  );
}
