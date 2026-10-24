import { EASE_OUT } from "@/lib/ease";

/** Fade-and-rise entrance shared by scene items; `delay` staggers them in seconds. */
export function riseIn(delay = 0) {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: EASE_OUT },
  } as const;
}
