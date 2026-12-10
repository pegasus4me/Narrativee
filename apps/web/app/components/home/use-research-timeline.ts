"use client";

import { useEffect, useState } from "react";
import {
  getResearchTimeline,
  type ResearchTimeline,
} from "@/lib/api/brand-brain";

interface ResearchTimelineState {
  readonly timeline: ResearchTimeline | null;
  readonly isLoading: boolean;
  readonly error: string | null;
}

/** Loads the brand's research timeline; refetches when the brand changes. */
export function useResearchTimeline(brandId: string): ResearchTimelineState {
  const [state, setState] = useState<ResearchTimelineState>({
    timeline: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState({ timeline: null, isLoading: true, error: null });
    getResearchTimeline(brandId, controller.signal)
      .then((timeline) => {
        if (!controller.signal.aborted)
          setState({ timeline, isLoading: false, error: null });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          timeline: null,
          isLoading: false,
          error:
            cause instanceof Error
              ? cause.message
              : "Could not load the research timeline",
        });
      });
    return () => controller.abort();
  }, [brandId]);

  return state;
}
