"use client";

import type { CreativeAngle, CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import CreativeAngleReview from "../CreativeAngleReview";
import type { useAngleCreatives } from "../useAngleCreatives";

type AngleCreatives = ReturnType<typeof useAngleCreatives>;

function creativeStatusIsBusy(
  status: AngleCreatives["statuses"][string] | undefined,
): boolean {
  return status?.state === "running" || status?.state === "queued";
}
type Proposals = NonNullable<CreativeRun["proposals"]>;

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
}

/** Milo's proposed angles, each to select or reject, with the summary behind them. */
export default function AnglesSection({
  run,
  proposals,
  busy,
  angleCreatives,
  onGenerate,
  onDecide,
}: AnglesSectionProps): React.ReactNode {
  const { t } = useLanguage();
  const selectedCount = Object.values(run.decisions).filter(
    (decision) => decision.decision === "approved",
  ).length;
  return (
    <section aria-label={t("Proposed angles")} className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">{t("Proposed angles")}</h2>
        <span className="text-xs text-muted-foreground">
          {selectedCount}/{proposals.angles.length} {t("selected")}
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {proposals.angles.map((angle) => (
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
        ))}
      </div>
    </section>
  );
}
