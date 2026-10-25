"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { DEMO_STEPS } from "./workflow-demo.data";

interface DemoStepRailProps {
  readonly stepIndex: number;
  readonly isPlaying: boolean;
  readonly onSelect: (index: number) => void;
}

/** The six product steps; the active one fills while it plays and any step can be jumped to. */
export default function DemoStepRail({
  stepIndex,
  isPlaying,
  onSelect,
}: DemoStepRailProps): React.ReactNode {
  const { t } = useLanguage();
  return (
    <ol className="m-0 flex list-none gap-1 p-0 sm:flex-col sm:gap-1.5 sm:overflow-visible">
      {DEMO_STEPS.map((step, index) => {
        const isActive = index === stepIndex;
        const isDone = index < stepIndex;
        return (
          <li key={step.phase} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-current={isActive ? "step" : undefined}
              className={`relative flex w-full items-center gap-2 overflow-hidden rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                isActive
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-neutral-500 hover:text-[#171717]"
              }`}
            >
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                  isActive || isDone
                    ? "bg-[#171717] text-white"
                    : "bg-neutral-200 text-neutral-500"
                }`}
              >
                {isDone ? "✓" : index + 1}
              </span>
              <span className={isActive ? undefined : "sr-only sm:not-sr-only"}>
                {t(step.label)}
              </span>
              {isActive && isPlaying && (
                <motion.span
                  key={stepIndex}
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-0.5 bg-[#171717]/30"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{
                    duration: step.durationMs / 1000,
                    ease: "linear",
                  }}
                />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
