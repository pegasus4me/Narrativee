import type { CreativeRun } from "./api/harness";

type CompetitorAd = NonNullable<CreativeRun["competitorAds"]>[number];
type AnalysedCompetitor = NonNullable<
  CreativeRun["competitiveAnalysis"]
>["competitors"][number];

export type ResearchStepId =
  | "understand"
  | "competitors"
  | "analysis"
  | "angles"
  | "review";

/** Where one research step stands; `blocked` is the current step of a stopped or failed run. */
export type ResearchStepState = "done" | "current" | "blocked" | "pending";

export interface ResearchStep {
  readonly id: ResearchStepId;
  readonly label: string;
  readonly state: ResearchStepState;
}

const STEP_LABELS: Readonly<Record<ResearchStepId, string>> = {
  understand: "Understand the product",
  competitors: "Find competitors",
  analysis: "Analyze the market",
  angles: "Develop angles",
  review: "Your review",
};

function completedSteps(run: CreativeRun): Record<ResearchStepId, boolean> {
  const hasAds = Boolean(run.competitorAds?.length);
  const hasAnalysis = Boolean(run.competitiveAnalysis);
  const hasAngles = Boolean(run.proposals);
  return {
    understand: run.events.length > 1 || hasAds || hasAnalysis || hasAngles,
    competitors: hasAds || hasAnalysis,
    analysis: hasAnalysis,
    angles: hasAngles,
    review: run.status === "completed",
  };
}

/** The five research steps in order, with the first unfinished one marked current. */
export function researchSteps(run: CreativeRun): ResearchStep[] {
  const done = completedSteps(run);
  const isHalted = run.status === "stopped" || run.status === "failed";
  let hasCurrent = false;
  return (Object.keys(STEP_LABELS) as ResearchStepId[]).map((id) => {
    if (done[id]) return { id, label: STEP_LABELS[id], state: "done" };
    if (hasCurrent) return { id, label: STEP_LABELS[id], state: "pending" };
    hasCurrent = true;
    return {
      id,
      label: STEP_LABELS[id],
      state: isHalted ? "blocked" : "current",
    };
  });
}

const META_SEARCH_PREFIX = "Searching Meta ads of ";

function brandKey(name: string): string {
  return name.trim().toLowerCase();
}

/** One brand the research looked at, with what it found for it. */
export interface ResearchedBrand {
  readonly name: string;
  readonly adCount: number;
  readonly analysis: AnalysedCompetitor | null;
}

/**
 * Every brand the research checked: analysed competitors and advertisers with ads first,
 * then brands whose Meta Ad Library search came back empty.
 */
export function researchedBrands(run: CreativeRun): ResearchedBrand[] {
  const brands = new Map<string, ResearchedBrand>();
  const add = (name: string) => {
    const key = brandKey(name);
    if (!key || brands.has(key)) return;
    const analysis =
      run.competitiveAnalysis?.competitors.find(
        (competitor) => brandKey(competitor.advertiser) === key,
      ) ?? null;
    const adCount =
      run.competitorAds?.filter((ad) => brandKey(ad.advertiser) === key)
        .length ?? 0;
    brands.set(key, { name: name.trim(), adCount, analysis });
  };
  run.competitiveAnalysis?.competitors.forEach((competitor) =>
    add(competitor.advertiser),
  );
  run.competitorAds?.forEach((ad) => add(ad.advertiser));
  run.events.forEach(({ message }) => {
    if (message.startsWith(META_SEARCH_PREFIX))
      add(message.slice(META_SEARCH_PREFIX.length));
  });
  return [...brands.values()].sort(
    (a, b) =>
      Number(Boolean(b.analysis)) - Number(Boolean(a.analysis)) ||
      b.adCount - a.adCount,
  );
}

export type ResearchAgent = "Atlas" | "Milo";

/** An activity event rewritten for people, newest first in `researchActivity`. */
export interface ResearchActivity {
  readonly at: string;
  readonly agent: ResearchAgent;
  readonly title: string;
  readonly detail: string | null;
  readonly isIssue: boolean;
}

interface ActivityRule {
  readonly prefix: string;
  readonly title: string;
  readonly agent?: ResearchAgent;
  readonly keepDetail?: boolean;
  readonly isIssue?: boolean;
}

// Backend event wording lives in apps/backend/src/studio/harness/harness.engine.ts.
const ACTIVITY_RULES: readonly ActivityRule[] = [
  {
    prefix: "Searching the web: ",
    title: "Searched the web",
    keepDetail: true,
  },
  {
    prefix: META_SEARCH_PREFIX,
    title: "Checked Meta ads of",
    keepDetail: true,
  },
  {
    prefix: "Finding research tools",
    title: "Looked for another research source",
  },
  {
    prefix: "A step needs attention",
    title: "Corrected a step that did not pass the evidence checks",
    isIssue: true,
  },
  {
    prefix: "The creative specialist is developing angle proposals",
    title: "Developing angle proposals",
    agent: "Milo",
  },
];

// Bookkeeping means nothing to the reader; the user's own directions are shown from `run.directions`.
const HIDDEN_ACTIVITY = ["Condensing saved research", "Your direction: "];

function describeEvent(message: string): Omit<ResearchActivity, "at"> {
  const rule = ACTIVITY_RULES.find(({ prefix }) => message.startsWith(prefix));
  if (!rule)
    return { agent: "Atlas", title: message, detail: null, isIssue: false };
  return {
    agent: rule.agent ?? "Atlas",
    title: rule.title,
    detail: rule.keepDetail ? message.slice(rule.prefix.length).trim() : null,
    isIssue: rule.isIssue ?? false,
  };
}

/** The run's events as a readable feed, newest first, without bookkeeping or repeats. */
export function researchActivity(run: CreativeRun): ResearchActivity[] {
  const items: ResearchActivity[] = [];
  for (const { at, message } of run.events) {
    if (HIDDEN_ACTIVITY.some((hidden) => message.startsWith(hidden))) continue;
    const item = { at, ...describeEvent(message) };
    const previous = items.at(-1);
    if (previous?.title === item.title && previous.detail === item.detail)
      continue;
    items.push(item);
  }
  return items.reverse();
}

/** A competitor ad with the delivery signals the research measured for it. */
export interface RankedCompetitorAd {
  readonly ad: CompetitorAd;
  readonly rank: number | null;
  readonly euReach: number | null;
  readonly daysRunning: number | null;
  readonly spendEur: { readonly low: number; readonly high: number } | null;
}

/** Competitor ads in ranking order; ads the ranking did not cover keep their collected order. */
export function rankedCompetitorAds(run: CreativeRun): RankedCompetitorAd[] {
  const ranking = new Map(
    run.adRanking?.ads.map((entry) => [entry.adId, entry]),
  );
  const spend = new Map(
    run.spendEstimate?.ads.map((entry) => [entry.adId, entry.spendEur]),
  );
  return (run.competitorAds ?? [])
    .map((ad) => {
      const entry = ranking.get(ad.id);
      return {
        ad,
        rank: entry?.rank ?? null,
        euReach:
          entry?.signal.basis === "eu_reach" ? entry.signal.euReach : null,
        daysRunning: entry?.daysRunning ?? null,
        spendEur: spend.get(ad.id) ?? null,
      };
    })
    .sort(
      (a, b) =>
        (a.rank ?? Number.POSITIVE_INFINITY) -
        (b.rank ?? Number.POSITIVE_INFINITY),
    );
}

type CoverageDimension = keyof NonNullable<
  CreativeRun["competitiveCoverage"]
>["dimensions"];

/** Points each coverage dimension can reach; mirrors the scoring in harness.engine.ts. */
export const COVERAGE_DIMENSIONS: ReadonlyArray<{
  readonly id: CoverageDimension;
  readonly label: string;
  readonly max: number;
}> = [
  { id: "competitorDiversity", label: "Competitor diversity", max: 20 },
  { id: "adSample", label: "Ad sample", max: 20 },
  { id: "performanceEvidence", label: "Delivery evidence", max: 20 },
  { id: "visualEvidence", label: "Visual evidence", max: 15 },
  { id: "marketScope", label: "Market scope", max: 15 },
  { id: "sourceDepth", label: "Source depth", max: 10 },
];

/** Splits the angle summary into its introduction, listed directions and follow-up notes. */
export function formatResearchSummary(summary: string): {
  introduction: string;
  directions: string[];
  notes: string[];
} {
  const match =
    /(?:\b(?:\d+|one|two|three|four|five)\s+)?distinct directions?:\s*(.*?)(?=\.\s|$)/i.exec(
      summary,
    );
  if (!match || match.index === undefined) {
    return { introduction: summary, directions: [], notes: [] };
  }

  const introduction = summary
    .slice(0, match.index)
    .trim()
    .replace(/[.\s]+$/, "");
  const directions = (match[1] ?? "")
    .replace(/,\s+and\s+/i, ", ")
    .split(/,\s+/)
    .map((direction) => direction.trim())
    .filter(Boolean);
  const remaining = summary
    .slice(match.index + match[0].length)
    .trim()
    .replace(/^[.!?\s]+/, "");
  const notes =
    remaining.match(/[^.!?]+[.!?]?/g)?.map((note) => note.trim()) ?? [];

  return { introduction, directions, notes };
}
