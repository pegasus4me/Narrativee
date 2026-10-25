"use client";

import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  CirclePause,
  LoaderCircle,
  Sparkles,
  Square,
} from "lucide-react";
import type { CreativeRun } from "@/lib/api/harness";
import type { ResearchActivity } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";

const STATUS_LABELS: Readonly<Record<CreativeRun["status"], string>> = {
  queued: "Research is queued",
  running: "Researching your product and competitors",
  awaiting_review: "Your creative angles are ready",
  completed: "Review complete",
  stopped: "Research paused",
  failed: "Research needs attention",
};

function StatusIcon({ status }: { status: CreativeRun["status"] }) {
  const props = { size: 16, "aria-hidden": true } as const;
  if (status === "queued" || status === "running")
    return <LoaderCircle {...props} className="animate-spin" />;
  if (status === "awaiting_review")
    return <Sparkles {...props} className="text-amber-500" />;
  if (status === "completed")
    return <CircleCheck {...props} className="text-emerald-600" />;
  if (status === "failed")
    return <CircleAlert {...props} className="text-destructive" />;
  return <CirclePause {...props} className="text-muted-foreground" />;
}

interface ResearchStatusBarProps {
  readonly run: CreativeRun;
  readonly currentActivity: ResearchActivity | undefined;
  readonly timer: ReactNode;
  readonly busy: boolean;
  readonly canResume: boolean;
  readonly error: string | null;
  readonly onStop: () => void;
  readonly onResume: () => void;
}

/** Run status with its controls, and the brief it is working on. */
export default function ResearchStatusBar({
  run,
  currentActivity,
  timer,
  busy,
  canResume,
  error,
  onStop,
  onResume,
}: ResearchStatusBarProps): React.ReactNode {
  const { t } = useLanguage();
  const isActive = run.status === "queued" || run.status === "running";
  const isHalted = run.status === "stopped" || run.status === "failed";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          role="status"
          className="flex min-w-0 items-center gap-2 text-sm font-medium"
        >
          <StatusIcon status={run.status} />
          {t(STATUS_LABELS[run.status])}
          {timer}
        </p>
        {isActive && (
          <button
            type="button"
            disabled={busy}
            onClick={onStop}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-40"
          >
            <Square size={13} aria-hidden="true" /> {t("Stop")}
          </button>
        )}
        {isHalted && (
          <button
            type="button"
            disabled={busy || !canResume}
            onClick={onResume}
            className="rounded-lg bg-foreground px-3 py-1.5 text-sm text-background disabled:opacity-40"
          >
            {t("Resume research")}
          </button>
        )}
      </div>
      <p
        className="line-clamp-2 text-sm text-muted-foreground"
        title={run.objective}
      >
        <span className="font-medium text-foreground">{run.productName}</span>
        {" · "}
        {run.objective}
      </p>
      {currentActivity && (
        <p
          aria-live="polite"
          className="flex min-w-0 items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm"
        >
          <span className="shrink-0 font-medium">{currentActivity.agent}:</span>
          <span className="truncate text-muted-foreground">
            {t(currentActivity.title)}
            {currentActivity.detail && ` ${currentActivity.detail}`}
          </span>
        </p>
      )}
      {(run.error || error) && (
        <p role="alert" className="text-sm text-destructive">
          {run.error ?? error}
        </p>
      )}
    </div>
  );
}
