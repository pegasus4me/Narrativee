import type {
  ListenedPost,
  ListeningReader,
  ListeningResult,
  MentionAnalysis,
  RawMention,
} from "./brand-listening.types";
import type { ListenedBrand, PendingMention } from "./brand-listening.store";
import { MENTIONS_PER_REQUEST } from "./mention-analysis";
import { trustpilotDomain } from "./social-handles";

/** The brand's own posts whose comments are read each pass: the newest that have any. */
export const POSTS_PER_ACCOUNT = 3;
/** Mentions the model reads per pass, so a first pass over a busy brand stays cheap; the rest wait for the next one. */
export const MAX_ANALYZED_PER_PASS = MENTIONS_PER_REQUEST * 3;

/** What a listening pass needs besides the reader: storage and the model. */
export interface ListeningDependencies {
  readonly reader: ListeningReader;
  readonly saveMentions: (mentions: readonly RawMention[]) => Promise<number>;
  readonly pendingMentions: (limit: number) => Promise<PendingMention[]>;
  readonly saveAnalysis: (id: string, analysis: MentionAnalysis) => Promise<void>;
  readonly analyze: (
    mentions: readonly PendingMention[],
  ) => Promise<(MentionAnalysis | null)[]>;
}

/** The newest posts that have comments, newest first. */
export function postsWorthReading(
  posts: readonly ListenedPost[],
): ListenedPost[] {
  return posts
    .filter((post) => post.comments > 0)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, POSTS_PER_ACCOUNT);
}

/**
 * Reads every source the brand has. A failing source is counted, not thrown, so one
 * blocked account or missing Trustpilot page does not hide what the others found.
 */
export async function readMentions(
  brand: ListenedBrand,
  reader: ListeningReader,
): Promise<{ mentions: RawMention[]; failed: number }> {
  const mentions: RawMention[] = [];
  let failed = 0;
  const attempt = async (label: string, read: () => Promise<RawMention[]>) => {
    try {
      mentions.push(...(await read()));
    } catch (error) {
      failed++;
      console.error("Brand listening source failed", brand.id, label, error);
    }
  };
  const { instagram, tiktok } = brand.handles;
  if (instagram)
    await attempt("instagram", async () => {
      const found: RawMention[] = [];
      for (const post of postsWorthReading(await reader.instagramPosts(instagram)))
        found.push(...(await reader.instagramComments(post)));
      return found;
    });
  if (tiktok)
    await attempt("tiktok", async () => {
      const found: RawMention[] = [];
      for (const post of postsWorthReading(await reader.tiktokPosts(tiktok)))
        found.push(...(await reader.tiktokComments(post)));
      return found;
    });
  const domain = trustpilotDomain(brand.url);
  if (domain)
    await attempt("trustpilot", () => reader.trustpilotReviews(domain));
  await attempt("reddit", () => reader.redditPosts(brand.name));
  return { mentions, failed };
}

/** Has the model read the brand's waiting mentions, a batch at a time. */
async function analyzePending(deps: ListeningDependencies): Promise<number> {
  const pending = await deps.pendingMentions(MAX_ANALYZED_PER_PASS);
  let analyzed = 0;
  for (let start = 0; start < pending.length; start += MENTIONS_PER_REQUEST) {
    const batch = pending.slice(start, start + MENTIONS_PER_REQUEST);
    const results = await deps.analyze(batch);
    for (const [index, analysis] of results.entries()) {
      const mention = batch[index];
      if (!mention || !analysis) continue;
      await deps.saveAnalysis(mention.id, analysis);
      analyzed++;
    }
  }
  return analyzed;
}

/** One listening pass: read what is new about the brand, store it, and have the model read it. */
export async function listenToBrand(
  brand: ListenedBrand,
  deps: ListeningDependencies,
): Promise<ListeningResult> {
  const { mentions, failed } = await readMentions(brand, deps.reader);
  const added = await deps.saveMentions(mentions);
  const analyzed = await analyzePending(deps);
  return { read: mentions.length, added, analyzed, failed };
}
