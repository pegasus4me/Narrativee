import { and, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../auth/auth";
import { brand, brandMention, siteAnalysis } from "../../auth/schema/schema";
import type {
  MentionAnalysis,
  MentionSource,
  RawMention,
  SocialHandles,
} from "./brand-listening.types";
import { socialHandlesFromLinks } from "./social-handles";
import { summarizeBrandVoice, type BrandVoice } from "./brand-voice";

/** How far back the summary looks; older talk says little about the brand today. */
const VOICE_WINDOW_DAYS = 90;
const MAX_MENTIONS_IN_VOICE = 500;
const MILLISECONDS_PER_DAY = 86_400_000;

/** What brand listening needs to know about a brand. */
export interface ListenedBrand {
  readonly id: string;
  readonly name: string;
  readonly url: string | null;
  readonly handles: SocialHandles;
}

const scannedLinks = z.object({ links: z.array(z.string()).catch([]) });

/** The handles saved on the brand, or read once from its latest scanned homepage and saved. */
async function resolveHandles(
  brandId: string,
  saved: SocialHandles | null,
): Promise<SocialHandles> {
  if (saved) return saved;
  const [scan] = await db
    .select({ document: siteAnalysis.rawDocument })
    .from(siteAnalysis)
    .where(
      and(eq(siteAnalysis.brandId, brandId), isNotNull(siteAnalysis.rawDocument)),
    )
    .orderBy(desc(siteAnalysis.createdAt))
    .limit(1);
  const parsed = scannedLinks.safeParse(scan?.document);
  const handles = socialHandlesFromLinks(parsed.success ? parsed.data.links : []);
  // Saved even when empty, so the next pass does not read the scan again; a user edit replaces it.
  await db
    .update(brand)
    .set({ socialHandles: handles })
    .where(eq(brand.id, brandId));
  return handles;
}

/** The brand as listening reads it, or null when it no longer exists. */
export async function loadListenedBrand(
  brandId: string,
): Promise<ListenedBrand | null> {
  const [row] = await db
    .select({
      id: brand.id,
      name: brand.name,
      url: brand.url,
      socialHandles: brand.socialHandles,
    })
    .from(brand)
    .where(eq(brand.id, brandId));
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    handles: await resolveHandles(row.id, row.socialHandles),
  };
}

/** Stores mentions not seen before and returns how many were new. */
export async function saveMentions(
  brandId: string,
  mentions: readonly RawMention[],
): Promise<number> {
  if (!mentions.length) return 0;
  const added = await db
    .insert(brandMention)
    .values(
      mentions.map((mention) => ({
        brandId,
        source: mention.source,
        externalId: mention.externalId,
        url: mention.url,
        text: mention.text,
        rating: mention.rating,
        likes: mention.likes,
        context: mention.context,
        publishedAt: mention.publishedAt ? new Date(mention.publishedAt) : null,
      })),
    )
    .onConflictDoNothing({
      target: [brandMention.brandId, brandMention.source, brandMention.externalId],
    })
    .returning({ id: brandMention.id });
  return added.length;
}

/** A stored mention the model has not read yet. */
export interface PendingMention {
  readonly id: string;
  readonly source: MentionSource;
  readonly text: string;
  readonly rating: number | null;
  readonly context: string | null;
}

/** The brand's mentions still waiting for the model, oldest first. */
export async function pendingMentions(
  brandId: string,
  limit: number,
): Promise<PendingMention[]> {
  return db
    .select({
      id: brandMention.id,
      source: brandMention.source,
      text: brandMention.text,
      rating: brandMention.rating,
      context: brandMention.context,
    })
    .from(brandMention)
    .where(and(eq(brandMention.brandId, brandId), isNull(brandMention.analysis)))
    .orderBy(brandMention.firstSeenAt)
    .limit(limit);
}

/** Saves what the model read in one mention. */
export async function saveAnalysis(
  mentionId: string,
  analysis: MentionAnalysis,
): Promise<void> {
  await db
    .update(brandMention)
    .set({ analysis })
    .where(eq(brandMention.id, mentionId));
}

/** A relevant mention as the workspace shows it. */
export interface ListedMention {
  readonly id: string;
  readonly source: MentionSource;
  readonly url: string;
  readonly text: string;
  readonly rating: number | null;
  readonly likes: number;
  readonly analysis: MentionAnalysis;
  readonly publishedAt: Date | null;
  readonly firstSeenAt: Date;
}

/** The brand's newest relevant mentions, newest first. */
export async function listBrandMentions(
  brandId: string,
  limit: number,
): Promise<ListedMention[]> {
  const rows = await db
    .select({
      id: brandMention.id,
      source: brandMention.source,
      url: brandMention.url,
      text: brandMention.text,
      rating: brandMention.rating,
      likes: brandMention.likes,
      analysis: brandMention.analysis,
      publishedAt: brandMention.publishedAt,
      firstSeenAt: brandMention.firstSeenAt,
    })
    .from(brandMention)
    .where(
      and(
        eq(brandMention.brandId, brandId),
        sql`(${brandMention.analysis} ->> 'relevant')::boolean`,
      ),
    )
    .orderBy(desc(brandMention.firstSeenAt), desc(brandMention.likes))
    .limit(limit);
  return rows.flatMap(({ analysis, ...row }) =>
    analysis ? [{ ...row, analysis }] : [],
  );
}

/** What people said about the brand over the last few months, summed up into themes. */
export async function loadBrandVoice(brandId: string): Promise<BrandVoice> {
  const since = new Date(Date.now() - VOICE_WINDOW_DAYS * MILLISECONDS_PER_DAY);
  const rows = await db
    .select({
      source: brandMention.source,
      url: brandMention.url,
      text: brandMention.text,
      likes: brandMention.likes,
      analysis: brandMention.analysis,
    })
    .from(brandMention)
    .where(
      and(
        eq(brandMention.brandId, brandId),
        isNotNull(brandMention.analysis),
        gte(brandMention.firstSeenAt, since),
      ),
    )
    .orderBy(desc(brandMention.firstSeenAt))
    .limit(MAX_MENTIONS_IN_VOICE);
  return summarizeBrandVoice(
    rows.flatMap(({ analysis, ...row }) => (analysis ? [{ ...row, analysis }] : [])),
  );
}
