import { listCompetitorAds, listSocialFinds } from "../../competitors";
import { listMarketTrends } from "../../market-trends";
import { listBrandMentions } from "./brand-listening.store";
import {
  buildResearchTimeline,
  MAX_TIMELINE_EVENTS,
  type TimelineEvent,
} from "./research-timeline";

/** Relevant mentions the timeline groups; about a month of a busy brand. */
const TIMELINE_MENTIONS = 300;
/** Rising searches the timeline reads; each is its own event. */
const TIMELINE_TRENDS = 40;

/** What monitoring found about the brand, as dated events, newest first; the home and the strategist both read it. */
export async function loadResearchTimeline(
  brandId: string,
  limit = MAX_TIMELINE_EVENTS,
): Promise<TimelineEvent[]> {
  const [mentions, ads, posts, trends] = await Promise.all([
    listBrandMentions(brandId, TIMELINE_MENTIONS),
    listCompetitorAds(brandId),
    listSocialFinds(brandId),
    listMarketTrends(brandId, TIMELINE_TRENDS),
  ]);
  return buildResearchTimeline({ mentions, ads, posts, trends }, limit);
}
