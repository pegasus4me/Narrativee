"use client";

import { useEffect, useState } from "react";
import { getStrategist, type StrategistState } from "@/lib/api/strategist";

interface StrategistLoad {
  readonly state: StrategistState | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  /** Takes a decided proposal off the list without reloading. */
  remove(proposalId: string): void;
}

/** Loads the strategist's latest review and the proposals waiting on the brand. */
export function useStrategist(brandId: string): StrategistLoad {
  const [state, setState] = useState<StrategistState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    getStrategist(brandId, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setState(loaded);
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load your strategist",
        );
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [brandId]);

  return {
    state,
    isLoading,
    error,
    remove: (proposalId) =>
      setState(
        (current) =>
          current && {
            ...current,
            proposals: current.proposals.filter(({ id }) => id !== proposalId),
          },
      ),
  };
}
