"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { DEMO_STEPS } from "./workflow-demo.data";

const FINAL_STEP_INDEX = DEMO_STEPS.findIndex((step) => step.phase === "ads");

interface DemoPhaseState {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly stepIndex: number;
  readonly isPlaying: boolean;
  readonly goTo: (index: number) => void;
}

/** Loops through the demo steps while the demo is on screen; holds on the ads step for reduced motion. */
export function useDemoPhase(): DemoPhaseState {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { amount: 0.3 });
  const shouldReduceMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const isPlaying = isInView && !shouldReduceMotion;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(
      () => setStepIndex((index) => (index + 1) % DEMO_STEPS.length),
      DEMO_STEPS[stepIndex]?.durationMs,
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex]);

  // Without animation, show the finished ads instead of a frozen first frame.
  const shownIndex =
    shouldReduceMotion && stepIndex === 0 ? FINAL_STEP_INDEX : stepIndex;

  return { ref, stepIndex: shownIndex, isPlaying, goTo: setStepIndex };
}
