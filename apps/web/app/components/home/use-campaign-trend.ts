"use client";

import { useEffect, useState } from "react";
import { getCreativePerformance } from "@/lib/api/meta";
import type { TrendPoint } from "./home-campaigns.types";

export const TREND_DAYS = 14;

interface CampaignTrend {
  readonly points: readonly TrendPoint[];
  readonly currency: string | null;
  readonly isLoading: boolean;
}

/** A campaign's daily spend and revenue; a failed or empty report simply reads as no results yet. */
export function useCampaignTrend(
  brandId: string,
  campaignId: string,
): CampaignTrend {
  const [trend, setTrend] = useState<CampaignTrend>({
    points: [],
    currency: null,
    isLoading: true,
  });

  useEffect(() => {
    const controller = new AbortController();
    getCreativePerformance(
      brandId,
      { kind: "campaign", id: campaignId },
      TREND_DAYS,
      controller.signal,
    )
      .then((report) => {
        if (controller.signal.aborted) return;
        const daily = Array.isArray(report.daily) ? report.daily : [];
        setTrend({
          points: daily.map((day) => ({
            date: day.date,
            spend: day.spend,
            revenue: day.purchaseValue,
          })),
          currency: report.currency,
          isLoading: false,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setTrend({ points: [], currency: null, isLoading: false });
      });
    return () => controller.abort();
  }, [brandId, campaignId]);

  return trend;
}
