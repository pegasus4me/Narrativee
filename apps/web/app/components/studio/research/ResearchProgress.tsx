"use client";

import { Check } from "lucide-react";
import type { ResearchStep, ResearchStepState } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";

const DOT_STYLES: Readonly<Record<ResearchStepState, string>> = {
  done: "bg-foreground text-background",
  current: "bg-foreground text-background ring-4 ring-foreground/10",
  blocked: "bg-amber-500 text-white",
  pending: "bg-muted text-muted-foreground",
};

/** The five research steps as a progress track. */
export default function ResearchProgress({
  steps,
}: {
  steps: readonly ResearchStep[];
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <ol
      aria-label={t("Research progress")}
      className="m-0 grid list-none grid-cols-5 gap-2 p-0"
    >
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={step.state === "current" ? "step" : undefined}
          className="min-w-0"
        >
          <div className="flex items-center gap-2">
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${DOT_STYLES[step.state]}`}
            >
              {step.state === "done" ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`h-px flex-1 ${step.state === "done" ? "bg-foreground" : "bg-border"}`}
              />
            )}
          </div>
          <p
            className={`mt-2 hidden text-xs sm:block ${
              step.state === "pending"
                ? "text-muted-foreground"
                : "font-medium text-foreground"
            }`}
          >
            {t(step.label)}
          </p>
          <span className="sr-only">
            {t(step.label)}: {t(step.state)}
          </span>
        </li>
      ))}
    </ol>
  );
}
