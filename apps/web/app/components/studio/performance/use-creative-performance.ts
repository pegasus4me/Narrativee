"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getCreativePerformance,
  syncCreativePerformance,
  type CreativePerformanceReport,
  type PerformanceScope,
} from "@/lib/api/meta";
import { mockPerformanceReport } from "./mock-performance-report";

/** Loads a creative file's, campaign's or brand's Meta report and lets the user trigger a fresh sync. */
export function useCreativePerformance(
  brandId: string,
  scope: PerformanceScope,
  days: number,
  creatives: readonly { assetId: string; projectId: string }[] = [],
  isDemo = false,
): {
  report: CreativePerformanceReport | null;
  isLoading: boolean;
  error: string | null;
  isSyncing: boolean;
  sync: () => Promise<void>;
} {
  const [report, setReport] = useState<CreativePerformanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [revision, setRevision] = useState(0);
  const { kind } = scope;
  const id = scope.kind === "brand" ? null : scope.id;

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    getCreativePerformance(
      brandId,
      kind === "brand" || !id ? { kind: "brand" } : { kind, id },
      days,
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        // An API running older code answers with another shape; fail the panel, not the page.
        if (!Array.isArray(result.creatives) || !Array.isArray(result.daily)) {
          setReport(null);
          setError("Performance data is unavailable. Please retry.");
          return;
        }
        setReport(result);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error ? cause.message : "Could not load results.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [brandId, kind, id, days, revision]);

  const sync = useCallback(async () => {
    setIsSyncing(true);
    setError(null);
    try {
      await syncCreativePerformance(brandId);
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sync failed.");
    } finally {
      setIsSyncing(false);
    }
  }, [brandId]);

  if (isDemo) {
    const demo = mockPerformanceReport(days, creatives);
    return { report: demo, isLoading: false, error: null, isSyncing, sync };
  }
  return { report, isLoading, error, isSyncing, sync };
}
