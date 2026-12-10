import type { CompetitorAdFind, SocialFindRow } from "../../competitors";
import type { ListedTrend } from "../../market-trends/market-trends.store";
import type { ListedMention } from "./brand-listening.store";
import type { MentionKind, MentionSource } from "./brand-listening.types";

/** Events the home timeline shows; older ones rarely change what the strategist does next. */
export const MAX_TIMELINE_EVENTS = 40;
const MAX_QUOTE_CHARS = 200;
const DAY_PREFIX = 10;
/** A first pass finds dozens of searches at once; the strongest few keep customers and competitors in view. */
const MAX_TRENDS_PER_DAY = 5;

/** Which side of monitoring an event comes from: the brand's own customers, its competitors, or searches in its category. */
export type TimelineFeed = "customers" | "competitors" | "trends";

/** Several mentions found on the same day, on one source, about one theme. */
export interface MentionsEvent {
  readonly type: "mentions";
  readonly id: string;
  readonly at: string;
  readonly source: MentionSource;
  readonly kind: MentionKind;
  readonly topic: string;
  readonly count: number;
  readonly quote: string;
  readonly url: string;
}

/** New Meta ads one competitor launched on the same day. */
export interface CompetitorAdsEvent {
  readonly type: "competitor-ads";
  readonly id: string;
  readonly at: string;
  readonly competitor: string;
  readonly count: number;
  readonly text: string;
  readonly url: string;
}

/** A viral TikTok post found on a competitor's profile or in the brand's category. */
export interface CompetitorPostEvent {
  readonly type: "competitor-post";
  readonly id: string;
  readonly at: string;
  /** Null when the post was found by searching the category, not on a saved competitor. */
  readonly competitor: string | null;
  readonly views: number;
  readonly hook: string;
  readonly url: string;
}

/** A search rising on Google in the brand's category. */
export interface TrendEvent {
  readonly type: "trend";
  readonly id: string;
  readonly at: string;
  /** The category term it rose around. */
  readonly term: string;
  readonly query: string;
  readonly growth: number;
  readonly isBreakout: boolean;
  readonly why: string;
  readonly url: string;
}

export type TimelineEvent =
  | MentionsEvent
  | CompetitorAdsEvent
  | CompetitorPostEvent
  | TrendEvent;

/** What the research timeline is built from. */
export interface TimelineSources {
  readonly mentions: readonly ListedMention[];
  readonly ads: readonly CompetitorAdFind[];
  readonly posts: readonly SocialFindRow[];
  readonly trends: readonly ListedTrend[];
}

/** The feed an event belongs to, for the timeline's filter. */
export function timelineFeed(event: TimelineEvent): TimelineFeed {
  if (event.type === "mentions") return "customers";
  return event.type === "trend" ? "trends" : "competitors";
}

const dayOf = (at: Date): string => at.toISOString().slice(0, DAY_PREFIX);
const clip = (text: string): string =>
  text.length > MAX_QUOTE_CHARS
    ? `${text.slice(0, MAX_QUOTE_CHARS).trimEnd()}…`
    : text;

function groupBy<T>(items: readonly T[], key: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of items)
    groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups.values()];
}

const latest = (dates: readonly Date[]): Date =>
  new Date(Math.max(...dates.map((date) => date.getTime())));

function mentionEvents(mentions: readonly ListedMention[]): MentionsEvent[] {
  return groupBy(
    mentions,
    ({ firstSeenAt, source, analysis }) =>
      `${dayOf(firstSeenAt)}|${source}|${analysis.kind}|${analysis.topic}`,
  ).map((group) => {
    const loudest = [...group].sort((a, b) => b.likes - a.likes)[0]!;
    return {
      type: "mentions",
      id: `mentions:${dayOf(loudest.firstSeenAt)}:${loudest.source}:${loudest.analysis.kind}:${loudest.analysis.topic}`,
      at: latest(group.map((mention) => mention.firstSeenAt)).toISOString(),
      source: loudest.source,
      kind: loudest.analysis.kind,
      topic: loudest.analysis.topic,
      count: group.length,
      quote: clip(loudest.text),
      url: loudest.url,
    };
  });
}

function adEvents(ads: readonly CompetitorAdFind[]): CompetitorAdsEvent[] {
  return groupBy(
    ads,
    ({ firstSeenAt, competitorId }) => `${dayOf(firstSeenAt)}|${competitorId}`,
  ).map((group) => {
    // The ad with words says the most about the angle; image-only ads have none.
    const example = group.find(({ ad }) => ad.text.trim()) ?? group[0]!;
    return {
      type: "competitor-ads",
      id: `competitor-ads:${dayOf(example.firstSeenAt)}:${example.competitorId}`,
      at: latest(group.map((find) => find.firstSeenAt)).toISOString(),
      competitor: example.competitorName,
      count: group.length,
      text: clip(example.ad.text.trim()),
      url: example.ad.sourceUrl,
    };
  });
}

function postEvents(posts: readonly SocialFindRow[]): CompetitorPostEvent[] {
  return posts.map(({ id, competitorName, post, insight, firstSeenAt }) => ({
    type: "competitor-post",
    id: `competitor-post:${id}`,
    at: firstSeenAt.toISOString(),
    competitor: competitorName,
    views: post.views,
    hook: clip(insight.hook),
    url: post.url,
  }));
}

const strongestFirst = (a: ListedTrend, b: ListedTrend): number =>
  Number(b.isBreakout) - Number(a.isBreakout) || b.growth - a.growth;

function trendEvents(trends: readonly ListedTrend[]): TrendEvent[] {
  const strongest = groupBy(trends, ({ firstSeenAt }) =>
    dayOf(firstSeenAt),
  ).flatMap((day) =>
    [...day].sort(strongestFirst).slice(0, MAX_TRENDS_PER_DAY),
  );
  return strongest.map(
    ({ id, term, query, growth, isBreakout, why, url, firstSeenAt }) => ({
      type: "trend",
      id: `trend:${id}`,
      at: firstSeenAt.toISOString(),
      term,
      query,
      growth,
      isBreakout,
      why,
      url,
    }),
  );
}

/** Turns what monitoring found into dated events, newest first: customer themes per day and source, competitor ads per day and competitor, viral posts, and the five strongest rising searches of each day. */
export function buildResearchTimeline(
  sources: TimelineSources,
  limit = MAX_TIMELINE_EVENTS,
): TimelineEvent[] {
  return [
    ...mentionEvents(sources.mentions),
    ...adEvents(sources.ads),
    ...postEvents(sources.posts),
    ...trendEvents(sources.trends),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}
