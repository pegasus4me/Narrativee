export interface DailyLimiter {
  /** Whether the key still has a run left today. */
  readonly hasLeft: (key: string) => boolean;
  /** Spends one run; false when the key is already at its daily cap. */
  readonly take: (key: string) => boolean;
}

/**
 * Caps runs per key per UTC day.
 * shortcut: counts live in this process's memory, so they reset on restart and are not shared between instances; move them to the database when the API runs on more than one.
 */
export function createDailyLimiter(
  maxPerDay: number,
  now: () => number = Date.now,
): DailyLimiter {
  let day = "";
  let counts = new Map<string, number>();
  const today = (): Map<string, number> => {
    const current = new Date(now()).toISOString().slice(0, 10);
    if (current !== day) {
      day = current;
      counts = new Map();
    }
    return counts;
  };
  return {
    hasLeft: (key) => (today().get(key) ?? 0) < maxPerDay,
    take: (key) => {
      const used = today().get(key) ?? 0;
      if (used >= maxPerDay) return false;
      counts.set(key, used + 1);
      return true;
    },
  };
}
