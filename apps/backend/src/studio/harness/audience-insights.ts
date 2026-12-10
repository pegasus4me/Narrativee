import { z } from "zod";
import type { BrandVoice } from "../../Brand/brand-listening/brand-voice";
import type { SocialInsightBrief } from "../../competitors/social-spying";
import type { MarketTrendBrief } from "../../market-trends/market-trends.store";
import { voiceSample, type ProductResearch } from "../../product-research";
import {
  angleSignalSchema,
  knownSignals,
  MAX_ANGLE_SIGNALS,
} from "./angle-signals";

// Enough to see the audience whole; the lead's whole context must stay under its input cap.
const MAX_THEMES = 12;
const QUOTES_PER_THEME = 2;
const QUOTE_CHARS = 240;
const MAX_SEARCHES = 15;
const WHY_CHARS = 200;
const MAX_POSTS = 6;
const POST_ITEMS = 3;
const POST_TEXT_CHARS = 160;
// Per source: about 60 quotes in all, the most the lead's input cap leaves room for.
const VOICES_PER_SOURCE = 15;
const MIN_INSIGHTS = 2;
const MAX_INSIGHTS = 8;

/**
 * What the research learned about the people it sells to, before looking at angles:
 * a pain, a desire, an objection or a buying trigger, each resting on real quotes or searches.
 */
export const audienceInsightSchema = z
  .object({
    kind: z.enum(["pain", "desire", "objection", "trigger"]),
    /** One sentence in plain words, as a strategist would brief a designer. */
    insight: z.string().min(10).max(300),
    evidence: z.array(angleSignalSchema).min(1).max(MAX_ANGLE_SIGNALS),
  })
  .strict();

export const audienceInsightsSchema = z
  .object({
    insights: z
      .array(audienceInsightSchema)
      .min(MIN_INSIGHTS)
      .max(MAX_INSIGHTS),
  })
  .strict();

export type AudienceInsight = z.infer<typeof audienceInsightSchema>;

interface AudienceData {
  readonly brandVoice?: BrandVoice;
  readonly marketTrends?: readonly MarketTrendBrief[];
  readonly socialInsights?: readonly SocialInsightBrief[];
  readonly productResearch?: ProductResearch;
}

// A plain cut, no ellipsis: evidence copied from a cut quote must still match the stored words.
const cut = (text: string, limit: number): string =>
  text.replace(/\s+/g, " ").trim().slice(0, limit);

/** Reviews and comments read for this product, cut down for a model's context; `where` and `text` are what evidence cites. */
export function buyerVoices(research: ProductResearch | undefined) {
  if (!research) return null;
  return {
    searchedFor: research.query,
    read: research.read,
    quotes: voiceSample(research, VOICES_PER_SOURCE).map(
      ({ source, where, about, rating, kind, text }) => ({
        source,
        where,
        about,
        rating,
        kind: kind ?? null,
        text: cut(text, QUOTE_CHARS),
      }),
    ),
  };
}

/** What buyers and customers say, what the category searches and what viral category posts show, cut down for the lead's context. */
export function audienceBrief(data: AudienceData) {
  return {
    buyerVoices: buyerVoices(data.productResearch),
    customers: data.brandVoice
      ? {
          mentions: data.brandVoice.mentions,
          sentiment: data.brandVoice.sentiment,
          themes: data.brandVoice.themes
            .slice(0, MAX_THEMES)
            .map(({ kind, topic, count, quotes }) => ({
              kind,
              topic,
              count,
              quotes: quotes
                .slice(0, QUOTES_PER_THEME)
                .map(({ text, url }) => ({
                  text: cut(text, QUOTE_CHARS),
                  url,
                })),
            })),
        }
      : null,
    risingSearches: (data.marketTrends ?? [])
      .slice(0, MAX_SEARCHES)
      .map(({ search, growth, why }) => ({
        search,
        growth,
        why: cut(why, WHY_CHARS),
      })),
    // Viral category posts inform the reading; they are not citable evidence.
    categoryPosts: (data.socialInsights ?? [])
      .slice(0, MAX_POSTS)
      .map((post) => ({
        foundOn: post.foundOn,
        hook: cut(post.hook, POST_TEXT_CHARS),
        objections: post.objections
          .slice(0, POST_ITEMS)
          .map((text) => cut(text, POST_TEXT_CHARS)),
        desires: post.desires
          .slice(0, POST_ITEMS)
          .map((text) => cut(text, POST_TEXT_CHARS)),
        buyerLanguage: post.buyerLanguage
          .slice(0, POST_ITEMS)
          .map((text) => cut(text, POST_TEXT_CHARS)),
      })),
  };
}

/**
 * The insights with their evidence rewritten in the stored words; throws, naming the insight,
 * when one rests on nothing the brand's data backs, so the lead fixes it.
 */
export function checkAudienceInsights(
  raw: unknown,
  data: AudienceData,
): AudienceInsight[] {
  const { insights } = audienceInsightsSchema.parse(raw);
  return insights.map((insight) => {
    const evidence = knownSignals(insight.evidence, data);
    if (!evidence.length)
      throw new Error(
        `The insight "${insight.insight}" cites no buyer voice, customer quote or rising search from context.audience as written. Copy a voice's where and its text word for word, a theme topic and one of its quotes, or a search and its growth.`,
      );
    return { ...insight, evidence };
  });
}
