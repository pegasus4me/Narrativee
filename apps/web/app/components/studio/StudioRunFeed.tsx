"use client";

import { PANEL_SCROLL_ATTRIBUTE } from "./StudioPanel";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { CreativeAngle, CreativeRun } from "@/lib/api/harness";
import { researchActivity, type ResearchActivity } from "@/lib/research-run";
import { useLanguage } from "../providers/language-context";
import AnglesSection from "./research/AnglesSection";
import StudioFindings from "./StudioFindings";
import type { useAngleCreatives } from "./useAngleCreatives";

type FeedEntry =
  | { readonly kind: "direction"; readonly at: number; readonly text: string }
  | {
      readonly kind: "activity";
      readonly at: number;
      readonly item: ResearchActivity;
    }
  | { readonly kind: "findings"; readonly at: number }
  | { readonly kind: "angles"; readonly at: number };

// Backend event wording lives in apps/backend/src/studio/harness/harness.engine.ts.
const FINDINGS_EVENT = "Competitive review ready";
const ANGLES_EVENT = "Creative angles are ready";

/** When the latest event with this prefix happened; the end of the feed when it was trimmed away. */
function eventTime(run: CreativeRun, prefix: string): number {
  const event = [...run.events]
    .reverse()
    .find(({ message }) => message.startsWith(prefix));
  return event ? Date.parse(event.at) : Number.POSITIVE_INFINITY;
}

/**
 * Directions, agent steps, the findings and the angles in the order they happened, so a new
 * direction lands below what the agents already delivered instead of above it.
 */
function feedEntries(run: CreativeRun): FeedEntry[] {
  const entries: FeedEntry[] = [
    ...(run.directions ?? []).map(({ at, text }) => ({
      kind: "direction" as const,
      at: Date.parse(at),
      text,
    })),
    ...researchActivity(run).map((item) => ({
      kind: "activity" as const,
      at: Date.parse(item.at),
      item,
    })),
    ...(run.competitiveAnalysis
      ? [{ kind: "findings" as const, at: eventTime(run, FINDINGS_EVENT) }]
      : []),
    ...(run.proposals
      ? [{ kind: "angles" as const, at: eventTime(run, ANGLES_EVENT) }]
      : []),
  ];
  // A block follows the step that announced it, even within the same millisecond.
  const order = { direction: 0, activity: 0, findings: 1, angles: 2 };
  return entries.sort((a, b) => a.at - b.at || order[a.kind] - order[b.kind]);
}

function Direction({ text }: { text: string }): React.ReactNode {
  return (
    <li className="flex justify-end">
      <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2 text-sm">
        {text}
      </p>
    </li>
  );
}

function Activity({ item }: { item: ResearchActivity }): React.ReactNode {
  const { t } = useLanguage();
  return (
    <li className="flex gap-2.5">
      <p
        className={`min-w-0 text-sm leading-6 ${item.isIssue ? "text-muted-foreground" : ""}`}
      >
        {t(item.title)}
        {item.detail && (
          <span className="text-muted-foreground"> {item.detail}</span>
        )}
      </p>
    </li>
  );
}

/**
 * The Studio panel's live view of a run, read like a conversation in time order: your directions,
 * what the agents did, the findings, the proposed angles with the creatives made from them. It follows
 * the newest item.
 */
export default function StudioRunFeed({
  run,
  isLoading,
  busy,
  timer,
  angleCreatives,
  onGenerate,
  onDecide,
  onRetryAds,
  children,
}: {
  run: CreativeRun | null;
  isLoading: boolean;
  busy: boolean;
  timer: ReactNode;
  angleCreatives: ReturnType<typeof useAngleCreatives>;
  onGenerate: (angle: CreativeAngle) => void;
  onDecide: (
    angleId: string,
    decision: "approved" | "rejected",
    feedback: string,
  ) => void;
  onRetryAds: () => void;
  children?: ReactNode;
}): React.ReactNode {
  const { t } = useLanguage();
  const endRef = useRef<HTMLDivElement>(null);
  const [showSteps, setShowSteps] = useState(false);
  const allEntries = run ? feedEntries(run) : [];
  const stepCount = allEntries.filter(({ kind }) => kind === "activity").length;
  // Hiding the agents' steps keeps your own directions in view.
  const entries = showSteps
    ? allEntries
    : allEntries.filter(({ kind }) => kind !== "activity");
  const isActive = run?.status === "queued" || run?.status === "running";
  // Steps are hidden by default, so the live line carries the newest one.
  const latestStep = run ? researchActivity(run)[0] : undefined;
  const isHalted = run?.status === "failed" || run?.status === "stopped";

  // Only a panel follows the feed; on a page, scrolling would pull the reader away from what they read.
  useEffect(() => {
    const area = endRef.current?.closest(`[${PANEL_SCROLL_ATTRIBUTE}]`);
    if (area) area.scrollTop = area.scrollHeight;
  }, [entries.length, run?.proposals, isActive]);

  if (isLoading && !run) return null;
  if (!run)
    return (
      <p className="text-sm text-muted-foreground">
        {t("Send a direction to start the research.")}
      </p>
    );
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        {stepCount > 0 && (
          <button
            type="button"
            aria-expanded={showSteps}
            aria-controls="studio-run-steps"
            onClick={() => setShowSteps((current) => !current)}
            className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronDown
              size={15}
              className={`transition-transform ${showSteps ? "" : "-rotate-90"}`}
            />
            {t(showSteps ? "Hide research steps" : "Show research steps")}
            <span className="text-xs">({stepCount})</span>
          </button>
        )}
        <ol id="studio-run-steps" className="m-0 list-none space-y-4 p-0">
          {entries.map((entry, index) => {
            const key = `${entry.kind}-${entry.at}-${index}`;
            if (entry.kind === "direction")
              return <Direction key={key} text={entry.text} />;
            if (entry.kind === "activity")
              return <Activity key={key} item={entry.item} />;
            if (entry.kind === "findings")
              return (
                <li key={key} className="py-4">
                  <StudioFindings
                    run={run}
                    analysis={run.competitiveAnalysis!}
                  />
                </li>
              );
            return (
              <li key={key} className="space-y-8 py-4">
                <AnglesSection
                  run={run}
                  proposals={run.proposals!}
                  busy={busy}
                  angleCreatives={angleCreatives}
                  onGenerate={onGenerate}
                  onDecide={onDecide}
                  onRetryAds={onRetryAds}
                />
                {children}
              </li>
            );
          })}
        </ol>
      </div>
      {isActive && (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <span className="size-2 animate-pulse rounded-full bg-primary" />
          <span>
            {t(
              run.activeAgent === "pixel"
                ? "Writing the ad angles…"
                : "Researching…",
            )}
            {latestStep && (
              <span className="text-foreground">
                {" "}
                {t(latestStep.title)}
                {latestStep.detail && ` ${latestStep.detail}`}
              </span>
            )}
          </span>
          {timer}
        </p>
      )}
      {isHalted && run.error && (
        <p className="text-sm text-muted-foreground">
          {run.error} {t("Send a direction to continue.")}
        </p>
      )}
      {/* Creatives made before the angles were reopened still have a place to show. */}
      {!run.proposals && children}
      <div ref={endRef} />
    </div>
  );
}
