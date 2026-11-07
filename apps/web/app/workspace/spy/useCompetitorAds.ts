"use client";

import { useEffect, useState } from "react";
import {
  listCompetitorAds,
  type CompetitorAdFind,
} from "@/lib/api/brand-brain";

/** What the spy page needs to render the brand's competitor ads. */
export interface CompetitorAdsState {
  readonly finds: readonly CompetitorAdFind[];
  readonly isLoading: boolean;
  readonly error: string | null;
}

/** Loads the competitor ads autopilot spying found for a brand. */
export function useCompetitorAds(brandId: string | null): CompetitorAdsState {
  const [state, setState] = useState<CompetitorAdsState>({
    finds: [],
    isLoading: false,
    error: null,
  });

  useEffect(() => {
    if (!brandId) {
      setState({ finds: [], isLoading: false, error: null });
      return;
    }
    let isCurrent = true;
    setState({ finds: [], isLoading: true, error: null });
    listCompetitorAds(brandId)
      .then((finds) => {
        if (isCurrent) setState({ finds, isLoading: false, error: null });
      })
      .catch((cause: unknown) => {
        if (isCurrent)
          setState({
            finds: [],
            isLoading: false,
            error:
              cause instanceof Error
                ? cause.message
                : "Could not load competitor ads.",
          });
      });
    return () => {
      isCurrent = false;
    };
  }, [brandId]);

  return state;
}
