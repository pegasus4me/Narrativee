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
};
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
export type CreativeRun = {
  id: string;
  activeAgent: "sage" | "pixel" | null;
  executionStartedAt?: number | null;
  createdAt?: string;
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
export const steerCreativeHarness = (id: string, text: string) =>
  request<{ run: CreativeRun }>(id, "/message", {
    method: "POST",
    body: JSON.stringify({ text }),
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
