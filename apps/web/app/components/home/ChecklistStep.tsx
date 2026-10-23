"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";
import { META_LOGO_URL } from "@/lib/social-platform-logos";
import type { GettingStartedStep } from "./getting-started-steps";

interface ChecklistStepProps {
  step: GettingStartedStep;
  number: number;
  isExpanded: boolean;
  onToggle: () => void;
  onCreateCampaign: () => void;
}

/** One checklist row; the expanded row shows why the step matters and its action. */
export default function ChecklistStep({
  step,
  number,
  isExpanded,
  onToggle,
  onCreateCampaign,
}: ChecklistStepProps) {
  const { t } = useLanguage();
  const buttonClass =
    "mt-3 inline-flex items-center rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background hover:opacity-90";

  return (
    <li className={`rounded-lg ${isExpanded ? "bg-muted/50" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        disabled={step.isDone}
        aria-expanded={step.isDone ? undefined : isExpanded}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm disabled:cursor-default"
      >
        <span
          aria-hidden="true"
          className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${step.isDone ? "bg-emerald-600 text-white" : "border border-border text-muted-foreground"}`}
        >
          {step.isDone ? <Check size={14} /> : number}
        </span>
        {step.id === "meta" && (
          <img
            src={META_LOGO_URL}
            alt=""
            aria-hidden="true"
            className="size-4 shrink-0 object-contain"
          />
        )}
        <span
          className={
            step.isDone
              ? "text-muted-foreground line-through"
              : "font-medium text-foreground"
          }
        >
          {t(step.title)}
        </span>
        {step.isDone && <span className="sr-only">{t("Completed")}</span>}
      </button>
      {isExpanded && (
        <div className="pb-3.5 pl-12 pr-3">
          <p className="text-sm text-muted-foreground">{t(step.description)}</p>
          {step.action.kind === "link" ? (
            <Link href={step.action.href} className={buttonClass}>
              {t(step.cta)}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onCreateCampaign}
              className={buttonClass}
            >
              {t(step.cta)}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
