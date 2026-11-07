import type { SocialInsightBrief } from "../../competitors/social-spying";
import { z } from "zod";
import type {
  ResponseInputItem,
  ResponseOutputItem,
} from "openai/resources/responses/responses";

/** Strategic families; a proposal set uses each at most once so angles truly differ. */
export const ANGLE_FAMILIES = [
  "problem_agitation",
  "objection_busting",
  "comparison",
  "social_proof",
  "routine_identity",
  "demonstration",
  "seasonal_moment",
  "product_proof",
] as const;

export const angleSchema = z
  .object({
    id: z.string().min(1).max(60),
    family: z.enum(ANGLE_FAMILIES),
    title: z.string().min(1).max(150),
    audience: z.string().min(1).max(600),
    problem: z.string().min(1).max(1000),
    message: z.string().min(1).max(1000),
    hook: z.string().min(1).max(500),
    visualDirection: z.string().min(1).max(1500),
    rationale: z.string().min(1).max(1500),
    hypothesis: z.string().min(1).max(1000),
    sourceUrls: z.array(z.string().min(1).max(2048)).min(1).max(6),
  })
  .strict();
export const proposalsSchema = z
  .object({
    summary: z.string().min(1).max(2000),
    angles: z.array(angleSchema).min(3).max(5),
  })
  .strict();
export type Proposals = z.infer<typeof proposalsSchema>;
/**
 * Builds the competitive analysis schema. The engine narrows `url` and `adId`
 * to the URLs and ads a run actually collected, so citations cannot drift.
 */
export function buildCompetitiveAnalysisSchema<
  TUrl extends z.ZodType<string>,
  TAdId extends z.ZodType<string>,
>(fields: { url: TUrl; adId: TAdId }) {
  return z
    .object({
      summary: z.string().min(80).max(2500),
      competitors: z
        .array(
          z
            .object({
              advertiser: z.string().min(1).max(180),
              relationship: z.enum(["direct", "adjacent", "substitute"]),
              positioning: z.string().min(20).max(700),
              observedAdIds: z.array(fields.adId).min(1).max(12),
              sourceUrls: z.array(fields.url).min(1).max(6),
            })
            .strict(),
        )
        .min(1)
        .max(8),
      creativePatterns: z
        .array(
          z
            .object({
              pattern: z.string().min(5).max(180),
              observation: z.string().min(20).max(700),
              adIds: z.array(fields.adId).min(1).max(12),
              sourceUrls: z.array(fields.url).min(1).max(6),
            })
            .strict(),
        )
        .min(1)
        .max(8),
      performanceSignals: z
        .array(
          z
            .object({
              platform: z.string().min(1).max(80),
              metric: z.string().min(1).max(100),
              value: z.string().min(1).max(120),
              evidenceExcerpt: z.string().min(10).max(500),
              sourceUrl: fields.url,
              qualification: z.string().min(20).max(500),
            })
            .strict(),
        )
        .max(12),
      opportunities: z
        .array(
          z
            .object({
              opportunity: z.string().min(10).max(300),
              rationale: z.string().min(20).max(700),
              sourceUrls: z.array(fields.url).min(1).max(6),
            })
            .strict(),
        )
        .min(1)
        .max(6),
      limitations: z.array(z.string().min(10).max(400)).max(8),
    })
    .strict();
}
export const competitiveAnalysisSchema = buildCompetitiveAnalysisSchema({
  url: z.string().url(),
  adId: z.string().regex(/^\d+$/),
});
export type CompetitiveAnalysis = z.infer<typeof competitiveAnalysisSchema>;
export type CompetitiveCoverage = {
  score: number;
  label: "low" | "partial" | "strong";
  dimensions: {
    competitorDiversity: number;
    adSample: number;
    visualEvidence: number;
    marketScope: number;
    performanceEvidence: number;
    sourceDepth: number;
  };
};
export type Source = { url: string; title: string };
export type ResearchAd = {
  id: string;
  advertiser: string;
  text: string;
  sourceUrl: string;
  landingUrl: string | null;
  format: string | null;
  media: string[];
  active: boolean | null;
  startedAt?: string | null;
  endedAt?: string | null;
  euReach?: number | null;
  /** Ads the library groups under this same creative, when the provider reports it. */
  variantCount?: number | null;
  platforms?: readonly string[];
};
export type CompetitorAd = ResearchAd & {
  relevance: string;
  relationship?: "direct" | "substitute";
};
export interface NumericRange {
  readonly low: number;
  readonly high: number;
}
/** Why an ad ranks where it does; Meta publishes reach only for EU-delivered ads. */
export type AdInvestmentSignal =
  | { readonly basis: "eu_reach"; readonly euReach: number }
  | { readonly basis: "delivery" };
/** A selected competitor ad ordered by observed investment, never by money. */
export interface RankedCompetitorAd {
  readonly rank: number;
  readonly adId: string;
  readonly advertiser: string;
  readonly sourceUrl: string;
  readonly daysRunning: number | null;
  readonly variantCount: number;
  /** Days running × live variants of the same creative. */
  readonly investmentScore: number;
  readonly signal: AdInvestmentSignal;
}
export interface CompetitorAdRanking {
  readonly ads: readonly RankedCompetitorAd[];
  readonly method: readonly string[];
}
/** What a group of ads shares; `label` is the keyword, phrase, format, offer, CTA or theme. */
export type AdSignalKind =
  | "keyword"
  | "phrase"
  | "format"
  | "offer"
  | "cta"
  | "theme";
/** How one recurring signal lines up with the investment rank of the ads carrying it. */
export interface AdSignalStat {
  readonly kind: AdSignalKind;
  readonly label: string;
  readonly adIds: readonly string[];
  readonly advertisers: readonly string[];
  /** Best investment rank among these ads; 1 is the creative competitors back most. */
  readonly bestRank: number;
  readonly averageRank: number;
  /** Sum of Meta-published EU reach over the ads that report it; null when none does. */
  readonly euReach: number | null;
  readonly maxDaysRunning: number | null;
  readonly maxVariants: number;
}
/** Opening line of a ranked ad, kept in the ad's own language. */
export interface AdHook {
  readonly adId: string;
  readonly advertiser: string;
  readonly rank: number;
  readonly text: string;
}
export interface AdvertiserAdProfile {
  readonly advertiser: string;
  readonly adCount: number;
  readonly bestRank: number;
  readonly formats: readonly string[];
  readonly themes: readonly string[];
}
/**
 * Deterministic analytics over a ranked ad set. `source` lets the brand's own
 * past ads reuse the same shape later so the two sets can be compared.
 */
export interface AdAnalytics {
  readonly source: "competitors";
  readonly adCount: number;
  readonly keywords: readonly AdSignalStat[];
  readonly phrases: readonly AdSignalStat[];
  readonly hooks: readonly AdHook[];
  readonly formats: readonly AdSignalStat[];
  readonly offers: readonly AdSignalStat[];
  readonly ctas: readonly AdSignalStat[];
  /** Grouped by the lead agent's creative patterns, validated against selected ad IDs. */
  readonly themes: readonly AdSignalStat[];
  readonly advertisers: readonly AdvertiserAdProfile[];
  /** Signals shared by several ads, best average investment rank first. */
  readonly topSignals: readonly AdSignalStat[];
  readonly method: readonly string[];
}
/** Display-only budget order of magnitude for people; never shown to the agents. */
export interface AdSpendEstimate {
  readonly adId: string;
  readonly advertiser: string;
  readonly euReach: number;
  readonly impressions: NumericRange;
  readonly spendEur: NumericRange;
}
export interface CompetitorSpendDisplay {
  readonly cpmMarket: string;
  readonly cpmEur: NumericRange;
  readonly ads: readonly AdSpendEstimate[];
  readonly advertisers: readonly {
    readonly advertiser: string;
    readonly estimatedAdCount: number;
    readonly spendEur: NumericRange;
  }[];
  readonly assumptions: readonly string[];
}
export type HarnessState = {
  input: ResponseInputItem[];
  pending: ResponseOutputItem[];
  results: Record<string, string>;
  inspected: Record<string, ResearchEndpoint>;
  round: number;
  executionStartedAt?: number;
  stalledRounds?: number;
  spentMicro: number;
  reservations: Record<string, number>;
  reservationStarted: Record<string, string>;
  sources: Source[];
  events: Array<{ at: string; message: string }>;
  researchCalls: number;
  /** Web searches for product facts, capped per run. */
  webResearchCalls?: number;
  /** Selected ads whose EU reach lookup was attempted, so retries never pay twice. */
  reachLookupAdIds?: string[];
  adResearchAttempted: boolean;
  reviewedAdIds?: string[];
  creativeConsulted: boolean;
  /** The user's directions already given to the agents, oldest first. */
  directions?: string[];
  competitorAds?: CompetitorAd[];
  adRanking?: CompetitorAdRanking;
  adAnalytics?: AdAnalytics;
  competitiveAnalysis?: CompetitiveAnalysis;
  competitiveCoverage?: CompetitiveCoverage;
  creativeDraft?: Proposals;
  proposals?: Proposals;
  /** Angles already delivered before the user asked for more; new proposals add to them. */
  previousAngles?: Proposals["angles"];
};
export type ResearchEndpoint = {
  id: string;
  method: "GET" | "POST";
  capability: string;
  input: unknown;
  cost: unknown;
};
/** A direction the user sent to a run from the Studio panel. */
export interface SteeringMessage {
  readonly at: string;
  readonly text: string;
}
/** The longest direction the Studio prompt accepts. */
export const MAX_STEERING_CHARS = 1000;
/** A competitor saved in Brand Brain, as the harness reads its ads. */
export interface SavedCompetitor {
  readonly name: string;
  readonly type: "direct" | "substitute";
  readonly domain: string | null;
  readonly metaPageId: string | null;
}
export type HarnessContext = {
  brandId: string;
  brandName: string;
  product: { id: string; name: string; description: string };
  category?: string;
  markets?: readonly string[];
  platforms?: readonly ("facebook" | "instagram")[];
  brandBrain: unknown;
  /** The brand's saved competitors; the worker reloads them from Brand Brain on every execution. */
  competitors?: readonly SavedCompetitor[];
  /** Decoded viral TikToks from social spying; the worker reloads them on every execution. */
  socialInsights?: readonly SocialInsightBrief[];
  priorResearch: unknown;
  leadModel: string;
  creativeModel: string;
};
export function initialState(): HarnessState {
  return {
    input: [],
    pending: [],
    results: {},
    inspected: {},
    round: 0,
    spentMicro: 0,
    reservations: {},
    reservationStarted: {},
    sources: [],
    events: [],
    researchCalls: 0,
    adResearchAttempted: false,
    creativeConsulted: false,
  };
}
export function validateProposals(value: unknown, sources: Source[]) {
  const parsed = proposalsSchema.parse(value);
  const known = new Set(sources.map(({ url }) => url));
  if (new Set(parsed.angles.map(({ id }) => id)).size !== parsed.angles.length)
    throw new Error("Give each angle a distinct ID.");
  if (
    new Set(parsed.angles.map(({ family }) => family)).size !==
    parsed.angles.length
  )
    throw new Error(
      "Each angle must come from a different family; replace the duplicates with another strategic approach.",
    );
  for (const angle of parsed.angles)
    if (angle.sourceUrls.some((url) => !known.has(url)))
      throw new Error(
        "Cite only source URLs returned by executed research tools.",
      );
  return parsed;
}
