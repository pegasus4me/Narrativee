import { createHash } from "node:crypto";
import type { HarnessState } from "./harness.schema";

// Leave time to save a resumable checkpoint before Trigger's 30-minute timeout.
export const HARNESS_DURATION_MS = 25 * 60 * 1000;
export const STALLED_ROUND_LIMIT = 5;

export class HarnessLimitError extends Error {}

function resultFingerprint(output: string): string | null {
  try {
    const result = JSON.parse(output);
    if (result?.error || result?.data?.error) return null;
    // Billing IDs and request metadata can change while the evidence stays identical.
    if (result && !Array.isArray(result) && typeof result === "object") {
      for (const key of ["callId", "costMicro", "budgetCostMicro", "request"])
        delete result[key];
    }
    const canonical = JSON.stringify(result, (_key, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
          )
        : value,
    );
    return createHash("sha256").update(canonical).digest("hex");
  } catch {
    return null;
  }
}

export function recordHarnessProgress(state: HarnessState) {
  const currentIds = new Set(
    state.pending.flatMap((item) =>
      item.type === "function_call" ? [item.call_id] : [],
    ),
  );
  const previous = new Set(
    Object.entries(state.results)
      .filter(([id]) => !currentIds.has(id))
      .map(([, output]) => resultFingerprint(output)),
  );
  const progressed = [...currentIds].some((id) => {
    const fingerprint = resultFingerprint(state.results[id] ?? "");
    return fingerprint !== null && !previous.has(fingerprint);
  });
  state.stalledRounds = progressed ? 0 : (state.stalledRounds ?? 0) + 1;
}
