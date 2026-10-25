"use client";

import { AnimatePresence, motion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";
import { useLanguage } from "../../providers/language-context";
import AdsScene from "./AdsScene";
import AnglesScene from "./AnglesScene";
import BrandScene from "./BrandScene";
import CampaignScene from "./CampaignScene";
import DemoStepRail from "./DemoStepRail";
import ResearchScene from "./ResearchScene";
import ResultsScene from "./ResultsScene";
import { useDemoPhase } from "./use-demo-phase";
import { DEMO_STEPS, type DemoPhase } from "./workflow-demo.data";

const SCENES: Readonly<Record<DemoPhase, () => React.ReactNode>> = {
  brand: BrandScene,
  campaign: CampaignScene,
  research: ResearchScene,
  angles: AnglesScene,
  ads: AdsScene,
  results: ResultsScene,
};

/** A looping mock of the Narrativee workspace, playing each product step from website to Meta results. */
export default function WorkflowDemo(): React.ReactNode {
  const { t } = useLanguage();
  const { ref, stepIndex, isPlaying, goTo } = useDemoPhase();
  const step = DEMO_STEPS[stepIndex] ?? DEMO_STEPS[0]!;
  const Scene = SCENES[step.phase];

  return (
    <div ref={ref} className="rounded-xl bg-neutral-100 p-2 sm:p-3">
      <p className="sr-only">
        {t(
          "Narrativee reads a website into a Brand Brain, studies the competitor ads with the most reach, proposes angles you select, turns them into Meta ads and tracks their results.",
        )}
      </p>
      <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-3 sm:flex-row sm:gap-6 sm:p-6">
        <nav aria-label={t("Product steps")} className="sm:w-40 sm:shrink-0">
          <DemoStepRail
            stepIndex={stepIndex}
            isPlaying={isPlaying}
            onSelect={goTo}
          />
        </nav>
        <div
          className="min-h-[400px] min-w-0 flex-1 sm:min-h-[420px]"
          aria-hidden="true"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step.phase}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              <p className="m-0 mb-3 text-sm font-medium text-neutral-500">
                {t(step.caption)}
              </p>
              <Scene />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
