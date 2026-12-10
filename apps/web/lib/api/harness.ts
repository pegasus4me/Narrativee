import type { AngleAds } from "../../../backend/src/studio/harness/angle-ads.types";
export type {
  AngleAds,
  AngleAdStatus,
} from "../../../backend/src/studio/harness/angle-ads.types";
import type { CampaignContext, CampaignGoal } from "./studio";
import { API_URL } from "../api-config";
import { billingFetch } from "./billing";

export type CreativeAngle = {
  id: string;
  title: string;
  audience: string;
  problem: string;
  message: string;
  hook: string;
  visualDirection: string;
  rationale: string;
  hypothesis: string;
  sourceUrls: string[];
  /** Every hook considered, scored 1–5 with why; the angle's hook is the best. Older runs have none. */
  hookOptions?: Array<{ text: string; score: number; reason: string }>;
  /** Customer themes and rising searches the angle rests on; runs before them have none. */
  signals?: AngleSignal[];
  /** The static ad format the strategist chose for it; older runs have none. */
  format?: string;
  /** The doubt the angle removes for its buyer (a missing-belief id); older runs have none. */
  missingBelief?: string;
};
/** A customer theme, a buyer's review or comment, or a rising search, copied from the research. */
export interface AngleSignal {
  kind: "customer" | "voice" | "trend";
  /** The theme's topic, where a buyer said it ("Amazon · ZIWI Peak Beef"), or the search. */
  label: string;
  /** A customer or buyer quote, or the search's growth. */
  detail: string;
  url: string | null;
}
/** A pain, desire, objection or buying trigger the research read from customers and searches. */
export interface AudienceInsight {
  kind: "pain" | "desire" | "objection" | "trigger";
  insight: string;
  evidence: AngleSignal[];
}
/** A keyword, phrase, format, offer, CTA or theme shared by selected competitor ads. */
export interface AdSignalStat {
  kind: "keyword" | "phrase" | "format" | "offer" | "cta" | "theme";
  label: string;
  adIds: string[];
  advertisers: string[];
  /** Best investment rank among these ads; 1 is the creative competitors back most. */
  bestRank: number;
  averageRank: number;
  euReach: number | null;
  maxDaysRunning: number | null;
  maxVariants: number;
}
/** Counts over the selected competitor ads tied to their investment rank; never conversions or money. */
export interface AdAnalytics {
  source: "competitors";
  adCount: number;
  keywords: AdSignalStat[];
  phrases: AdSignalStat[];
  hooks: Array<{
    adId: string;
    advertiser: string;
    rank: number;
    text: string;
  }>;
  formats: AdSignalStat[];
  offers: AdSignalStat[];
  ctas: AdSignalStat[];
  themes: AdSignalStat[];
  advertisers: Array<{
    advertiser: string;
    adCount: number;
    bestRank: number;
    formats: string[];
    themes: string[];
  }>;
  topSignals: AdSignalStat[];
  method: string[];
}
/** How an angle's ad did against the brand's own average; unjudged: it spent enough but the account had no ROAS to compare with. */
export type AngleVerdict =
  | "not_launched"
  | "too_early"
  | "winning"
  | "flat"
  | "losing"
  | "unjudged";

/** One angle's Meta results since its ad went live. */
export interface AngleResult {
  angleId: string;
  verdict: AngleVerdict;
  spend: number;
  purchases: number;
  roas: number | null;
}

/** A round's results per angle, in the ad account's currency. */
export interface RoundResults {
  currency: string | null;
  angles: AngleResult[];
}

/** One of the brand's past Meta ads with what it returned. */
export interface HistoryAd {
  adId: string;
  name: string;
  spend: number;
  roas: number | null;
  linkCtr: number | null;
}

/** What the brand's own Meta account says worked, judged against its own average. */
export interface AccountHistory {
  currency: string;
  ads: number;
  spend: number;
  roas: number | null;
  judgedBy: "roas" | "linkCtr";
  winners: HistoryAd[];
  losers: HistoryAd[];
}

export type CreativeRun = {
  id: string;
  activeAgent: "sage" | "pixel" | null;
  executionStartedAt?: number | null;
  createdAt?: string;
  /** When the run last changed; for a completed run, when research finished. */
  updatedAt?: string;
  status:
    | "queued"
    | "running"
    | "awaiting_review"
    | "completed"
    | "stopped"
    | "failed";
  objective: string;
  productName: string;
  events: Array<{ at: string; message: string }>;
  /** Directions the user sent from the Studio panel, oldest first. */
  directions?: Array<{ at: string; text: string }>;
  sources: Array<{ url: string; title: string }>;
  /** Runs before the audience step have none. */
  audienceInsights?: AudienceInsight[];
  /** How many reviews and comments the run read per source; runs before product research have none. */
  productResearch?: {
    query: string;
    read: Record<"trustpilot" | "amazon" | "reddit" | "tiktok", number>;
    failed: Array<"trustpilot" | "amazon" | "reddit" | "tiktok">;
  };
  /** The brand's last year of Meta ads as the strategist read it; null when no ad account was connected, absent on older runs. */
  accountHistory?: AccountHistory | null;
  /** Each angle's Meta verdict, once its ads recorded their creatives; null before that. */
  roundResults?: RoundResults | null;
  competitorAds?: Array<{
    id: string;
    advertiser: string;
    text: string;
    sourceUrl: string;
    landingUrl: string | null;
    format: string | null;
    media: string[];
    active: boolean | null;
    startedAt?: string | null;
    relevance: string;
  }>;
  competitiveAnalysis?: {
    summary: string;
    competitors: Array<{
      advertiser: string;
      relationship: "direct" | "adjacent" | "substitute";
      positioning: string;
      observedAdIds: string[];
      sourceUrls: string[];
    }>;
    creativePatterns: Array<{
      pattern: string;
      observation: string;
      adIds: string[];
      sourceUrls: string[];
    }>;
    performanceSignals: Array<{
      platform: string;
      metric: string;
      value: string;
      evidenceExcerpt: string;
      sourceUrl: string;
      qualification: string;
    }>;
    opportunities: Array<{
      opportunity: string;
      rationale: string;
      sourceUrls: string[];
    }>;
    limitations: string[];
  } | null;
  adRanking?: {
    ads: Array<{
      rank: number;
      adId: string;
      advertiser: string;
      sourceUrl: string;
      daysRunning: number | null;
      variantCount: number;
      signal: { basis: "eu_reach"; euReach: number } | { basis: "delivery" };
    }>;
  } | null;
  adAnalytics?: AdAnalytics | null;
  /** Spend range implied by Meta EU reach and a market CPM band; an estimate, not reported spend. */
  spendEstimate?: {
    cpmMarket: string;
    cpmEur: { low: number; high: number };
    ads: Array<{
      adId: string;
      advertiser: string;
      euReach: number;
      spendEur: { low: number; high: number };
    }>;
  } | null;
  competitiveCoverage?: {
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
  } | null;
  proposals: { summary: string; angles: CreativeAngle[] } | null;
  decisions: Record<
    string,
    { decision: "approved" | "rejected"; feedback: string }
  >;
  /** The ads the server makes from the approved angles once research finishes. */
  angleAds?: AngleAds;
  spentMicro: number;
  budgetMicro: number;
  error: string | null;
};
async function request<T>(
  projectId: string,
  path = "",
  init?: RequestInit,
): Promise<T> {
  const response = await billingFetch(
    `${API_URL}/studio/projects/${encodeURIComponent(projectId)}/harness${path}`,
    {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...init?.headers },
    },
  );
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok || !data)
    throw new Error(data?.error ?? "Research is unavailable. Please retry.");
  return data;
}
export const getCreativeHarness = (id: string, signal?: AbortSignal) =>
  request<{
    available: boolean;
    run: CreativeRun | null;
    campaignGoal: CampaignGoal | null;
    campaignContext: CampaignContext;
    campaignId: string | null;
  }>(id, "", { signal });
export const launchCreativeHarness = (id: string) =>
  request<{ run: CreativeRun }>(id, "", {
    method: "POST",
    body: "{}",
  });
/** Sends a direction to the research: it starts, steers, resumes or reopens the run. */
export const steerCreativeHarness = (
  id: string,
  text: string,
  revise = false,
) =>
  request<{ run: CreativeRun }>(id, "/message", {
    method: "POST",
    body: JSON.stringify(revise ? { text, revise } : { text }),
  });
export const controlCreativeHarness = (
  id: string,
  runId: string,
  action: "stop" | "resume",
) =>
  request<{ run: CreativeRun }>(id, `/${encodeURIComponent(runId)}/${action}`, {
    method: "POST",
    body: "{}",
  });
/** Queues the run's failed ads again. */
/** Opens the next round of a judged round's campaign; the brief starts its research. */
export const startNextRound = (id: string) =>
  request<{ projectId: string; brief: string }>(id, "/next-round", {
    method: "POST",
    body: "{}",
  });
export const retryAngleAds = (id: string, runId: string) =>
  request<{ run: CreativeRun }>(id, `/${encodeURIComponent(runId)}/ads/retry`, {
    method: "POST",
    body: "{}",
  });
export const reviewCreativeAngle = (
  id: string,
  runId: string,
  angleId: string,
  decision: "approved" | "rejected",
  feedback: string,
) =>
  request<{ run: CreativeRun }>(id, `/${encodeURIComponent(runId)}/review`, {
    method: "POST",
    body: JSON.stringify({ angleId, decision, feedback }),
  });
