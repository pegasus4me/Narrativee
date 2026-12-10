import type { TimelineEvent } from "@/lib/api/brand-brain";

/** The timeline's filter: everything, the brand's customers, its competitors, or searches rising in its category. */
export type TimelineFilter = "all" | "customers" | "competitors" | "trends";

/** The side of monitoring an event comes from. */
export function timelineFeed(
  event: TimelineEvent,
): Exclude<TimelineFilter, "all"> {
  if (event.type === "mentions") return "customers";
  return event.type === "trend" ? "trends" : "competitors";
}

/** Keeps the events the filter shows. */
export function filterTimeline(
  events: readonly TimelineEvent[],
  filter: TimelineFilter,
): TimelineEvent[] {
  if (filter === "all") return [...events];
  return events.filter((event) => timelineFeed(event) === filter);
}

const AGE_UNITS = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const satisfies readonly [Intl.RelativeTimeFormatUnit, number][];

/** How long ago something happened, in the reader's language, such as "2 hours ago". */
export function timeAgo(
  iso: string,
  now: Date = new Date(),
  locale = "en",
): string {
  const elapsed = Math.max(0, now.getTime() - Date.parse(iso));
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, ms] of AGE_UNITS)
    if (elapsed >= ms) return format.format(-Math.floor(elapsed / ms), unit);
  return format.format(0, "minute");
}

/** Short view counts for viral posts, such as 1.2M. */
export function compactNumber(value: number, locale = "en"): string {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}
