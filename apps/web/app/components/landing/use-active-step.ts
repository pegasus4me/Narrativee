import { useCallback, useEffect, useRef, useState } from "react";

/** Index of the vertical center closest to `target`, or 0 when there are none. */
export function nearestIndex(
  centers: readonly number[],
  target: number,
): number {
  let nearest = 0;
  let nearestDistance = Infinity;
  centers.forEach((center, index) => {
    const distance = Math.abs(center - target);
    if (distance >= nearestDistance) return;
    nearest = index;
    nearestDistance = distance;
  });
  return nearest;
}

/**
 * Tracks which step is closest to the middle of the screen while the visitor
 * scrolls, so one step is always active, even above the first or below the last.
 * Attach `stepRef(index)` to each step element.
 */
export function useActiveStep(): {
  activeIndex: number;
  stepRef: (index: number) => (element: HTMLElement | null) => void;
} {
  const [activeIndex, setActiveIndex] = useState(0);
  const elements = useRef<(HTMLElement | null)[]>([]);

  const update = useCallback(() => {
    const centers = elements.current.map((element) => {
      const { top, height } = element?.getBoundingClientRect() ?? {
        top: Infinity,
        height: 0,
      };
      return top + height / 2;
    });
    setActiveIndex(nearestIndex(centers, window.innerHeight / 2));
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const stepRef = (index: number) => (element: HTMLElement | null) => {
    elements.current[index] = element;
  };

  return { activeIndex, stepRef };
}
