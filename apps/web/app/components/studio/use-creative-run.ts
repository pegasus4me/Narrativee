"use client";

import { useEffect, useRef, useState } from "react";
import type { CampaignGoal } from "@/lib/api/studio";
import {
  getCreativeHarness,
  steerCreativeHarness,
  type CreativeRun,
} from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import { angleAdsProgress } from "./angle-ads-progress";
import { peekBrief, takeBrief } from "./brief-handoff";

// How often a run that is researching or making ads is read again.
const POLL_MS = 2500;

/** A creative's research run, kept fresh while it works, with one way to change it. */
export interface CreativeRunState {
  readonly run: CreativeRun | null;
  readonly goal: CampaignGoal | null;
  /** Whether research can start or resume for this creative. */
  readonly available: boolean;
  readonly loading: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  /** A brief from Home or a strategist's test, waiting for the creative's product. */
  readonly pendingBrief: string;
  /** Runs one change to the run and shows its result; errors land in `error`. */
  readonly perform: (
    work: () => Promise<{ run: CreativeRun }>,
  ) => Promise<void>;
}

/**
 * Loads a creative's run and polls it while research or its ads are in progress.
 * With `startsBrief`, a waiting brief starts research as soon as the creative has a product.
 */
export function useCreativeRun(
  projectId: string,
  options: {
    readonly productId: string | null;
    readonly startsBrief?: boolean;
    readonly reloadToken?: number;
  },
): CreativeRunState {
  const { t } = useLanguage();
  const { productId, startsBrief = false, reloadToken = 0 } = options;
  const [run, setRun] = useState<CreativeRun | null>(null);
  const [goal, setGoal] = useState<CampaignGoal | null>(null);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const result = await getCreativeHarness(projectId, controller.signal);
        if (controller.signal.aborted) return;
        setRun(result.run);
        setAvailable(result.available);
        setGoal(result.campaignGoal);
        setError(null);
        // Research and the ads made after it both report through the run.
        if (
          result.run &&
          (["queued", "running"].includes(result.run.status) ||
            angleAdsProgress(result.run.angleAds).isMaking)
        )
          timer = setTimeout(refresh, POLL_MS);
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : t("Could not load research"),
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [projectId, busy, t, reloadToken]);

  async function perform(work: () => Promise<{ run: CreativeRun }>) {
    setBusy(true);
    setError(null);
    try {
      const result = await work();
      setRun(result.run);
      window.dispatchEvent(new Event("studio-campaigns-changed"));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Research could not be updated"),
      );
    } finally {
      setBusy(false);
    }
  }

  const [pendingBrief, setPendingBrief] = useState("");
  useEffect(() => setPendingBrief(peekBrief(projectId)), [projectId]);
  const startingBrief = useRef(false);
  useEffect(() => {
    if (!startsBrief || loading || run || busy || !available) return;
    if (!pendingBrief || !productId || startingBrief.current) return;
    startingBrief.current = true;
    void perform(async () => {
      const started = await steerCreativeHarness(projectId, pendingBrief);
      takeBrief(projectId);
      setPendingBrief("");
      return started;
    }).finally(() => {
      startingBrief.current = false;
    });
    // perform only reads state through its own setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    startsBrief,
    loading,
    run,
    busy,
    available,
    pendingBrief,
    productId,
    projectId,
  ]);

  return { run, goal, available, loading, busy, error, pendingBrief, perform };
}
