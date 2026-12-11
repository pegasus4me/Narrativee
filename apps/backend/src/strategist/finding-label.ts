import type { TimelineEvent } from "../Brand/brand-listening/research-timeline";
import type { FindingSource } from "./strategist.types";

const SOURCE_NAMES = {
  instagram: "Instagram comments",
  tiktok: "TikTok comments",
  trustpilot: "Trustpilot",
  reddit: "Reddit",
} as const;

/** A finding in one short line, as a proposal cites it: where it was seen and what it says. */
export function findingLabel(event: TimelineEvent): string {
  switch (event.type) {
    case "mentions":
      return `${SOURCE_NAMES[event.source]} · ${event.count} ${event.kind}${event.count === 1 ? "" : "s"} about ${event.topic}`;
    case "competitor-ads":
      return `Meta Ad Library · ${event.competitor} launched ${event.count} new ad${event.count === 1 ? "" : "s"}`;
    case "competitor-post":
      return `TikTok · viral post${event.competitor ? ` by ${event.competitor}` : " in your category"} (${event.views.toLocaleString("en")} views)`;
    case "trend":
      return `Google Trends · "${event.query}" ${event.isBreakout ? "Breakout" : `+${event.growth}%`}`;
  }
}

/** The words behind a finding: a customer quote, an ad's text, a post's hook, or why a search matters. */
export function findingDetail(event: TimelineEvent): string {
  switch (event.type) {
    case "mentions":
      return event.quote;
    case "competitor-ads":
      return event.text;
    case "competitor-post":
      return event.hook;
    case "trend":
      return event.why;
  }
}

/** Where a finding was seen, for its logo. */
export function findingSource(event: TimelineEvent): FindingSource {
  if (event.type === "mentions") return event.source;
  if (event.type === "competitor-ads") return "meta";
  return event.type === "trend" ? "google" : "tiktok";
}
