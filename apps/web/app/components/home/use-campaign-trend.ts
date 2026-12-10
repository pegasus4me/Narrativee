"use client";

import { useEffect, useState } from "react";
import {
  getCreativePerformance,
  type PerformanceMetrics,
} from "@/lib/api/meta";
import type { TrendPoint } from "./home-campaigns.types";
import { toTrendPoints } from "./trend-paths";

export const TREND_DAYS = 14;

interface CampaignTrend {
  readonly points: readonly TrendPoint[];
  readonly currency: string | null;
  /** The window's totals, for the figures beside the campaign; null until read. */
  readonly totals: PerformanceMetrics | null;
  readonly isLoading: boolean;
}

/** A campaign's daily spend and revenue, and its totals over the same days; a failed or empty report simply reads as no results yet. */
export function useCampaignTrend(
  brandId: string,
  campaignId: string,
): CampaignTrend {
  const [trend, setTrend] = useState<CampaignTrend>({
    points: [],
    currency: null,
    totals: null,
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
          points: toTrendPoints(daily),
          currency: report.currency,
          totals: report.totals ?? null,
          isLoading: false,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setTrend({
            points: [],
            currency: null,
            totals: null,
            isLoading: false,
          });
      });
    return () => controller.abort();
  }, [brandId, campaignId]);

  return trend;
}
