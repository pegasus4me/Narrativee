"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";
import ChecklistStep from "./ChecklistStep";
import { buildGettingStartedSteps } from "./getting-started-steps";
import { useGettingStarted } from "./use-getting-started";

const DISMISS_KEY_PREFIX = "narrativee:getting-started-dismissed:";

function readDismissed(brandId: string): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY_PREFIX + brandId) === "1";
  } catch {
    return false;
  }
}

function saveDismissed(brandId: string): void {
  try {
    window.localStorage.setItem(DISMISS_KEY_PREFIX + brandId, "1");
  } catch {
    // Private mode: the card simply comes back next visit.
  }
}

interface GettingStartedChecklistProps {
  brandId: string;
  firstCampaignId: string | null;
  creativeCount: number;
  onCreateCampaign: () => void;
}

/** New-user checklist on Home; hides itself once every step is done or the user dismisses it. */
export default function GettingStartedChecklist({
  brandId,
  firstCampaignId,
  creativeCount,
  onCreateCampaign,
}: GettingStartedChecklistProps) {
  const { t } = useLanguage();
  const setup = useGettingStarted(brandId);
  const [isDismissed, setIsDismissed] = useState(() => readDismissed(brandId));
  const [openStepId, setOpenStepId] = useState<string | null>(null);

  if (!setup || isDismissed) return null;
  const steps = buildGettingStartedSteps({
    ...setup,
    firstCampaignId,
    creativeCount,
  });
  const doneCount = steps.filter((step) => step.isDone).length;
  if (doneCount === steps.length) return null;
  const nextStepId = steps.find((step) => !step.isDone)?.id;
  const expandedId = openStepId ?? nextStepId;

  function dismiss() {
    saveDismissed(brandId);
    setIsDismissed(true);
  }

  return (
    <section
      aria-labelledby="getting-started-heading"
      className="rounded-xl border border-border bg-background p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="getting-started-heading" className="text-sm font-semibold">
            {t("Get started with Narrativee")}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {doneCount} / {steps.length} {t("steps done")}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("Hide checklist")}
          title={t("Hide checklist")}
          className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={doneCount}
        aria-label={t("Setup progress")}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-tertiary via-tertiary/45 to-tertiary bg-[length:200%_100%] transition-[width] duration-500 animate-[gradient-shift_3s_ease_infinite] motion-reduce:animate-none"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>
      <ol className="mt-4 space-y-1">
        {steps.map((step, index) => (
          <ChecklistStep
            key={step.id}
            step={step}
            number={index + 1}
            isExpanded={!step.isDone && step.id === expandedId}
            onToggle={() => setOpenStepId(step.id)}
            onCreateCampaign={onCreateCampaign}
          />
        ))}
      </ol>
    </section>
  );
}
