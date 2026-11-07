"use client";

import type { ReactNode } from "react";
import type { CreativeAngle, CreativeRun } from "@/lib/api/harness";
import {
  rankedCompetitorAds,
  researchActivity,
  researchedBrands,
  researchSteps,
} from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import CreativeAgentTeam from "../CreativeAgentTeam";
import type { useAngleCreatives } from "../useAngleCreatives";
import ActivityFeed from "./ActivityFeed";
import AdAnalyticsSection from "./AdAnalyticsSection";
import AnglesSection from "./AnglesSection";
import CompetitorAdsSection, {
  type ReferencePicking,
} from "./CompetitorAdsSection";
import CompetitorsSection from "./CompetitorsSection";
import EvidencePanel from "./EvidencePanel";
import InsightsSection from "./InsightsSection";
import ResearchFindings from "./ResearchFindings";
import ResearchProgress from "./ResearchProgress";
import ResearchStatusBar from "./ResearchStatusBar";
import ReferenceSelection, {
  type ReferenceSelectionProps,
} from "./ReferenceSelection";

export interface StudioResearchViewProps {
  readonly run: CreativeRun | null;
  readonly isLoading: boolean;
  readonly busy: boolean;
  readonly canResume: boolean;
  readonly error: string | null;
  readonly timer: ReactNode;
  readonly startedAt: number | undefined;
  readonly angleCreatives: ReturnType<typeof useAngleCreatives>;
  readonly picking: ReferencePicking;
  readonly referenceSelection: ReferenceSelectionProps;
  readonly onStop: () => void;
  readonly onResume: () => void;
  readonly onGenerate: (angle: CreativeAngle) => void;
  readonly onDecide: (
    angleId: string,
    decision: "approved" | "rejected",
    feedback: string,
  ) => void;
  readonly children?: ReactNode;
}

type RunBodyProps = Pick<
  StudioResearchViewProps,
  | "busy"
  | "angleCreatives"
  | "picking"
  | "referenceSelection"
  | "onGenerate"
  | "onDecide"
> & { readonly run: CreativeRun };

function RunBody({
  run,
  busy,
  angleCreatives,
  picking,
  referenceSelection,
  onGenerate,
  onDecide,
}: RunBodyProps): React.ReactNode {
  const { t } = useLanguage();
  const isActive = run.status === "queued" || run.status === "running";
  const brands = researchedBrands(run);
  return (
    <>
      <ResearchFindings run={run} brands={brands} isActive={isActive} />
      <CompetitorsSection brands={brands} isActive={isActive} />
      <CompetitorAdsSection
        ads={rankedCompetitorAds(run)}
        isActive={isActive}
        picking={run.proposals ? picking : undefined}
      />
      {run.adAnalytics && <AdAnalyticsSection analytics={run.adAnalytics} />}
      {run.competitiveAnalysis && (
        <InsightsSection analysis={run.competitiveAnalysis} />
      )}
      {run.proposals && <ReferenceSelection {...referenceSelection} />}
      {run.proposals ? (
        <AnglesSection
          run={run}
          proposals={run.proposals}
          busy={busy}
          angleCreatives={angleCreatives}
          onGenerate={onGenerate}
          onDecide={onDecide}
        />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {t(
            isActive
              ? "The agents are researching. Proposed angles will appear here."
              : "No proposed angles yet.",
          )}
        </p>
      )}
    </>
  );
}

/**
 * The research behind one creative, read top to bottom: status and progress, what Atlas
 * found, the competitors and their ads, the angles to review, then the creatives made.
 */
export default function StudioResearchView(
  props: StudioResearchViewProps,
): React.ReactNode {
  const { t } = useLanguage();
  const { run } = props;
  return (
    <section aria-label={t("Creative strategy")} className="min-w-0 space-y-8">
      {run && (
        <div className="space-y-6 rounded-2xl border border-border bg-background p-5 md:p-6">
          <ResearchStatusBar
            run={run}
            currentActivity={
              run.status === "running" ? researchActivity(run)[0] : undefined
            }
            timer={props.timer}
            busy={props.busy}
            canResume={props.canResume}
            error={props.error}
            onStop={props.onStop}
            onResume={props.onResume}
          />
          <ResearchProgress steps={researchSteps(run)} />
        </div>
      )}
      <div className="grid min-w-0 gap-10 2xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 divide-y divide-border [&>*]:py-10 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
          {props.isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t("Loading research…")}
            </p>
          ) : run ? (
            <RunBody
              run={run}
              busy={props.busy}
              angleCreatives={props.angleCreatives}
              picking={props.picking}
              referenceSelection={props.referenceSelection}
              onGenerate={props.onGenerate}
              onDecide={props.onDecide}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t(
                "Send a direction below or launch research to see the agent activity here.",
              )}
            </p>
          )}
          {props.children}
        </div>
        <aside className="min-w-0 space-y-8 border-t border-border pt-10 2xl:border-t-0 2xl:pt-0 2xl:sticky 2xl:top-6 2xl:max-h-[calc(100dvh-3rem)] 2xl:self-start 2xl:overflow-y-auto 2xl:pr-1">
          <section aria-labelledby="research-team" className="space-y-3">
            <h2 id="research-team" className="text-sm font-semibold">
              {t("Research team")}
            </h2>
            <div className="[&>div]:grid-cols-1">
              <CreativeAgentTeam
                activeAgent={run?.status === "running" ? run.activeAgent : null}
                startedAt={props.startedAt}
              />
            </div>
          </section>
          {run && <ActivityFeed items={researchActivity(run)} />}
          {run && <EvidencePanel run={run} />}
        </aside>
      </div>
    </section>
  );
}
