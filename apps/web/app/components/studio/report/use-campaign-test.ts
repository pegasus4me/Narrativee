"use client";

import { useEffect, useState } from "react";
import { getCampaignTest, type StrategistProposal } from "@/lib/api/strategist";

/**
 * The strategist's test behind a campaign, or null for a campaign made by hand
 * (or while it loads, or when it cannot be read: the page then shows the run alone).
 */
export function useCampaignTest(
  brandId: string | null,
  campaignId: string,
): StrategistProposal | null {
  const [proposal, setProposal] = useState<StrategistProposal | null>(null);
  useEffect(() => {
    if (!brandId) return;
    const controller = new AbortController();
    getCampaignTest(brandId, campaignId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setProposal(result.proposal);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [brandId, campaignId]);
  return proposal;
}
