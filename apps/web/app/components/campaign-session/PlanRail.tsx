"use client";

import { Check } from "lucide-react";
import { useLanguage } from "../providers/language-context";
import type { PlanState, PlanStep, SessionNeed } from "./session-steps";

const NEED_LABELS: Readonly<Record<SessionNeed["kind"], string>> = {
  product: "Choose the product",
  start: "Start the research",
  "retry-run": "Pick up where I stopped",
  "retry-ads": "Try a failed ad again",
  launch: "Launch the ads",
  "next-round": "Start the next round",
};

function StepMark({ state }: { state: PlanState }): React.ReactNode {
  if (state === "done")
    return <Check size={13} className="text-muted-foreground" />;
  if (state === "running" || state === "waiting")
    return <span className="size-2 rounded-full bg-[#FF00C8]" />;
  return <span className="size-1.5 rounded-full bg-muted-foreground/40" />;
}

/** The round's plan as a short checklist, with what needs the brand and what a win looks like. */
export default function PlanRail({
  round,
  plan,
  need,
  winSignal,
}: {
  round: number;
  plan: readonly PlanStep[];
  need: SessionNeed | null;
  /** What a win looks like for this test, when the strategist set one. */
  winSignal: string | null;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <aside aria-label={t("Plan")} className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="m-0 text-sm font-semibold text-foreground">
          {t("Plan · round {n}").replace("{n}", String(round))}
        </h2>
        <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
          {plan.map(({ id, label, state }) => (
            <li
              key={id}
              aria-current={
                state === "running" || state === "waiting" ? "step" : undefined
              }
              className={`flex items-center gap-2.5 text-sm ${
                state === "running" || state === "waiting"
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <span aria-hidden="true" className="flex w-3.5 justify-center">
                <StepMark state={state} />
              </span>
              {t(label)}
            </li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-xs text-muted-foreground">{t("Needs you")}</h2>
        <p
          className={`m-0 text-sm ${need ? "font-semibold text-foreground" : "text-muted-foreground"}`}
        >
          {need ? t(NEED_LABELS[need.kind]) : t("Nothing right now")}
        </p>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-xs text-muted-foreground">{t("Winning")}</h2>
        <p className="m-0 text-sm text-muted-foreground">
          {t("No results yet")}
        </p>
        {winSignal && (
          <p className="m-0 text-xs text-muted-foreground">
            <span className="font-semibold">{t("A win")}:</span> {winSignal}
          </p>
        )}
      </section>
    </aside>
  );
}
