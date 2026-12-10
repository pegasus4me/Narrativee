"use client";

import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  CirclePause,
  LoaderCircle,
} from "lucide-react";
import { useLanguage } from "../providers/language-context";
import type { CreativeRun } from "@/lib/api/harness";
import type { AdsProgress } from "./angle-ads-progress";

const LABELS: Record<CreativeRun["status"], string> = {
  queued: "Research is queued",
  running: "Researching your competitors' ads",
  awaiting_review: "Your creative angles are ready",
  completed: "Research done",
  stopped: "Research paused",
  failed: "Research needs attention",
};

/** One line saying where a test is: researching, making its ads, done, or stuck. */
export default function RunStatusLine({
  run,
  timer,
  ads,
}: {
  run: CreativeRun;
  timer: ReactNode;
  ads: AdsProgress;
}): ReactNode {
  const { t } = useLanguage();
  const isResearching = run.status === "queued" || run.status === "running";
  const isWorking = isResearching || ads.isMaking;
  const label = ads.isMaking
    ? `${t("Making your ads")} · ${ads.made}/${ads.total}`
    : run.status === "completed" && ads.made
      ? `${ads.made} ${t(ads.made === 1 ? "ad ready" : "ads ready")}`
      : run.status === "completed" && ads.total
        ? t("The ads could not be made")
        : t(LABELS[run.status]);
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium">
      {isWorking && (
        <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
      )}
      {!isWorking && run.status === "completed" && (
        <CircleCheck size={16} aria-hidden="true" className="text-emerald-600" />
      )}
      {run.status === "failed" && (
        <CircleAlert size={16} aria-hidden="true" className="text-destructive" />
      )}
      {run.status === "stopped" && (
        <CirclePause
          size={16}
          aria-hidden="true"
          className="text-muted-foreground"
        />
      )}
      {label}
      {isResearching && timer}
    </p>
  );
}
