"use client";

import type { CreativeRun } from "@/lib/api/harness";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import NeedCard, { type NeedActions } from "./NeedCard";
import SessionStepRow from "./SessionStepRow";
import StrategistSays from "./StrategistSays";
import YouMessage from "./YouMessage";
import type { SessionItem } from "./session-steps";

/** The finished ads right after the brief, ahead of the research that led to them. */
function adsFirst(items: readonly SessionItem[]): SessionItem[] {
  const isAds = (item: SessionItem) =>
    item.kind === "step" && item.id === "ads" && item.state === "done";
  const ads = items.filter(isAds);
  const rest = items.filter((item) => !isAds(item));
  const firstStep = rest.findIndex((item) => item.kind !== "you");
  const at = firstStep === -1 ? rest.length : firstStep;
  return [...rest.slice(0, at), ...ads, ...rest.slice(at)];
}

/** One round's feed: the brief, each step with what it found, and what waits on the brand. */
export default function RoundFeed({
  items,
  run,
  creatives,
  brandName,
  actions,
}: {
  items: readonly SessionItem[];
  run: CreativeRun | null;
  creatives: readonly StudioCreativeSummary[];
  brandName?: string;
  actions: NeedActions;
}): React.ReactNode {
  return (
    <ol className="m-0 flex list-none flex-col gap-5 p-0">
      {adsFirst(items).map((item) => {
        if (item.kind === "you")
          return <YouMessage key={item.key} text={item.text} />;
        if (item.kind === "say")
          return <StrategistSays key={item.key} line={item.line} />;
        if (item.kind === "need")
          return <NeedCard key={item.key} need={item.need} actions={actions} />;
        return (
          <SessionStepRow
            key={item.key}
            id={item.id}
            state={item.state}
            run={run}
            creatives={creatives}
            brandName={brandName}
          />
        );
      })}
    </ol>
  );
}
