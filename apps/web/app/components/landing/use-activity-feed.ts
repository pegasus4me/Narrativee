import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

const LINE_INTERVAL_MS = 1300;
const HOLD_WHEN_DONE_MS = 3200;

/**
 * How many lines of a looping activity feed are showing: one more every
 * moment, a pause once all are in, then back to empty. Visitors who ask for
 * reduced motion get the full feed at once.
 */
export function useActivityFeed(total: number): number {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const done = count >= total;
    const timer = setTimeout(
      () => setCount(done ? 0 : count + 1),
      done ? HOLD_WHEN_DONE_MS : LINE_INTERVAL_MS,
    );
    return () => clearTimeout(timer);
  }, [count, total, reduceMotion]);

  return reduceMotion ? total : count;
}
