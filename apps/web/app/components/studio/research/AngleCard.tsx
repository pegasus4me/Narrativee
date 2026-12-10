"use client";

import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import type {
  AngleAdStatus,
  CreativeAngle,
  CreativeRun,
} from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import { angleEvidence } from "./angle-evidence";
import AngleEvidenceList from "./AngleEvidenceList";
import HooksConsidered from "./HooksConsidered";

function AdStatus({
  status,
  busy,
  onRetry,
}: {
  status: AngleAdStatus;
  busy: boolean;
  onRetry: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  if (status.state === "done")
    return (
      <p role="status" className="flex items-center gap-2 text-xs">
        <CircleCheck
          size={14}
          aria-hidden="true"
          className="text-emerald-600"
        />
        {t("Ad ready in your library")}
        {!!status.basedOn.length && (
          <span className="text-muted-foreground">
            · {t("Styled after")} {status.basedOn.join(", ")}
          </span>
        )}
      </p>
    );
  if (status.state === "failed")
    return (
      <div role="alert" className="space-y-2 text-xs">
        <p className="flex items-start gap-2 text-destructive">
          <CircleAlert
            size={14}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          {t(status.error)}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={onRetry}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-40"
        >
          {t("Try again")}
        </button>
      </div>
    );
  return (
    <p
      role="status"
      className="flex items-center gap-2 text-xs text-muted-foreground"
    >
      <LoaderCircle size={14} aria-hidden="true" className="animate-spin" />
      {t(
        status.state === "running" ? "Making this ad…" : "Waiting for its turn",
      )}
    </p>
  );
}

/** One angle the strategist chose, what it rests on, and where its ad stands. */
export default function AngleCard({
  angle,
  run,
  busy,
  onRetryAds,
}: {
  angle: CreativeAngle;
  run: CreativeRun;
  busy: boolean;
  onRetryAds: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const status = run.angleAds?.[angle.id];
  return (
    <article className="space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">{angle.title}</h3>
      <p className="text-sm font-medium">{angle.hook}</p>
      <p className="text-sm text-muted-foreground">{angle.message}</p>
      <HooksConsidered angle={angle} />
      <AngleEvidenceList items={angleEvidence(angle, run.competitorAds)} />
      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
          {t("Angle details")}
        </summary>
        <dl className="mt-3 space-y-2">
          {[
            ["Audience", angle.audience],
            ["Customer problem", angle.problem],
            ["Visual direction", angle.visualDirection],
            ["Why this angle", angle.rationale],
            ["Hypothesis to test", angle.hypothesis],
          ].map(([label, text]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{t(label!)}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </details>
      {status && (
        <div className="border-t border-border pt-3">
          <AdStatus status={status} busy={busy} onRetry={onRetryAds} />
        </div>
      )}
    </article>
  );
}
