"use client";

import { useEffect, useState } from "react";
import { getBrandBrain } from "@/lib/api/brand-brain";
import { listStudioCampaigns, listStudioProjects } from "@/lib/api/studio";
import { buildHomeCampaignRows } from "./build-home-campaign-rows";
import type { HomeCampaignRow } from "./home-campaigns.types";

interface HomeCampaignsState {
  readonly rows: readonly HomeCampaignRow[];
  readonly isLoading: boolean;
  readonly error: string | null;
}

const LOADING: HomeCampaignsState = { rows: [], isLoading: true, error: null };

/** Loads the brand's campaigns with their goal, markets and products for the Home list. */
export function useHomeCampaigns(brandId: string | null): HomeCampaignsState {
  const [state, setState] = useState<HomeCampaignsState>(LOADING);

  useEffect(() => {
    if (!brandId) return;
    const controller = new AbortController();
    setState(LOADING);
    Promise.all([
      listStudioCampaigns(brandId, controller.signal),
      listStudioProjects(brandId, controller.signal),
      getBrandBrain(brandId),
    ])
      .then(([campaigns, projects, brain]) => {
        if (controller.signal.aborted) return;
        setState({
          rows: buildHomeCampaignRows(
            campaigns,
            projects,
            brain.products ?? [],
          ),
          isLoading: false,
          error: null,
        });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          rows: [],
          isLoading: false,
          error:
            cause instanceof Error
              ? cause.message
              : "Could not load campaigns.",
        });
      });
    return () => controller.abort();
  }, [brandId]);

  return state;
}
