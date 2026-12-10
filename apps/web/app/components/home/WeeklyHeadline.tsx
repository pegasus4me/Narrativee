"use client";

import { useLanguage } from "../providers/language-context";
import { useResearchTimeline } from "./use-research-timeline";
import { useStrategist } from "./use-strategist";
import { buildWeeklyHeadline } from "./weekly-headline";

/** The line above the home prompt bar: what monitoring found this week and what the strategist has ready. */
export default function WeeklyHeadline({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { language } = useLanguage();
  // shortcut: loads its own copy of the timeline and proposals, so starting a test below won't update the count until reload; share the state if that matters.
  const { timeline } = useResearchTimeline(brandId);
  const { state } = useStrategist(brandId);
  if (!timeline || !state) return null;

  const segments = buildWeeklyHeadline({
    events: timeline.events,
    proposalCount: state.proposals.length,
    language,
  });
  return (
    <h1 className="m-0 mb-8 text-balance text-center text-2xl font-medium leading-snug text-muted-foreground">
      {segments.map((segment, index) =>
        segment.isStrong ? (
          <strong key={index} className="font-semibold text-foreground">
            {segment.text}
          </strong>
        ) : (
          segment.text
        ),
      )}
    </h1>
  );
}
