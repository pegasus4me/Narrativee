"use client";

import type { CreativeAngle, CreativeRun } from "@/lib/api/harness";
import { formatResearchSummary } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import CreativeAngleReview from "../CreativeAngleReview";
import AngleCard from "./AngleCard";
import type { useAngleCreatives } from "../useAngleCreatives";

type AngleCreatives = ReturnType<typeof useAngleCreatives>;

function creativeStatusIsBusy(
  status: AngleCreatives["statuses"][string] | undefined,
): boolean {
  return status?.state === "running" || status?.state === "queued";
}
type Proposals = NonNullable<CreativeRun["proposals"]>;

function ResearchSummary({ summary }: { summary: string }): React.ReactNode {
  const { t } = useLanguage();
  const { introduction, directions, notes } = formatResearchSummary(summary);
  const evidence = notes.find((note) => /evidence|ads?/i.test(note));
  const caveats = notes.filter((note) =>
    /verified|invent|confirm|uncertain/i.test(note),
  );
  const otherNotes = notes.filter(
    (note) => note !== evidence && !caveats.includes(note),
  );
  return (
    <details className="group rounded-xl bg-muted/50 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">
        {t("Research summary")}
      </summary>
      <div className="mt-3 max-w-3xl space-y-3 text-sm leading-6">
        {introduction && (
          <p className="text-muted-foreground">{introduction}.</p>
        )}
        {!!directions.length && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("Proposed directions")}
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {directions.map((direction) => (
                <li key={direction}>{direction}</li>
              ))}
            </ul>
          </div>
        )}
        {evidence && (
          <p>
            <span className="font-medium">{t("Evidence")}: </span>
            {evidence}
          </p>
        )}
        {!!caveats.length && (
          <p>
            <span className="font-medium">{t("Needs confirmation")}:</span>{" "}
            {caveats.join(" ")}
          </p>
        )}
        {otherNotes.map((note) => (
          <p key={note} className="text-muted-foreground">
            {note}
          </p>
        ))}
      </div>
    </details>
  );
}

interface AnglesSectionProps {
  readonly run: CreativeRun;
  readonly proposals: Proposals;
  readonly busy: boolean;
  readonly angleCreatives: AngleCreatives;
  readonly onGenerate: (angle: CreativeAngle) => void;
  readonly onDecide: (
    angleId: string,
    decision: "approved" | "rejected",
    feedback: string,
  ) => void;
  readonly onRetryAds: () => void;
}

/**
 * The angles with the summary behind them. When the server made their ads, each card shows
 * what the angle rests on and its ad; older runs keep the select, reject and generate controls.
 */
export default function AnglesSection({
  run,
  proposals,
  busy,
  angleCreatives,
  onGenerate,
  onDecide,
  onRetryAds,
}: AnglesSectionProps): React.ReactNode {
  const { t } = useLanguage();
  const hasServerAds = Object.keys(run.angleAds ?? {}).length > 0;
  const selectedCount = Object.values(run.decisions).filter(
    (decision) => decision.decision === "approved",
  ).length;
  return (
    <section aria-label={t("Proposed angles")} className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">
          {t(hasServerAds ? "Angles to test" : "Proposed angles")}
        </h2>
        {!hasServerAds && (
          <span className="text-xs text-muted-foreground">
            {selectedCount}/{proposals.angles.length} {t("selected")}
          </span>
        )}
      </div>
      <ResearchSummary summary={proposals.summary} />
      <div className="grid gap-4 lg:grid-cols-2">
        {proposals.angles.map((angle) =>
          hasServerAds ? (
            <AngleCard
              key={`${run.id}-${angle.id}`}
              angle={angle}
              run={run}
              busy={busy}
              onRetryAds={onRetryAds}
            />
          ) : (
            <CreativeAngleReview
              key={`${run.id}-${angle.id}`}
              angle={angle}
              saved={run.decisions[angle.id]}
              disabled={busy}
              creativeStatus={angleCreatives.statuses[angle.id]}
              // Other angles stay clickable: they queue behind the one generating.
              generateDisabled={creativeStatusIsBusy(
                angleCreatives.statuses[angle.id],
              )}
              outputs={angleCreatives.outputs}
              onOutputsChange={angleCreatives.setOutputs}
              onGenerate={() => onGenerate(angle)}
              onDecide={(decision, feedback) =>
                onDecide(angle.id, decision, feedback)
              }
            />
          ),
        )}
      </div>
    </section>
  );
}
