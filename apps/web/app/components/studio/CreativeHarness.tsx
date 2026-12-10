"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Play, Square } from "lucide-react";
import { useLanguage } from "../providers/language-context";
import {
  launchCreativeHarness,
  controlCreativeHarness,
  retryAngleAds,
  reviewCreativeAngle,
  type CreativeAngle,
} from "@/lib/api/harness";
import { useAngleCreatives } from "./useAngleCreatives";
import {
  MAX_REFERENCE_ADS,
  referenceAdCandidates,
  type AngleReference,
} from "@/lib/angle-creative-brief";
import type { ImportedReference } from "./research/ReferenceSelection";
import { useCreativeRun } from "./use-creative-run";
import RunStatusLine from "./RunStatusLine";
import { angleAdsProgress } from "./angle-ads-progress";
import ResearchTimer from "./ResearchTimer";
import { StudioResearchView } from "./research";
import StudioRunFeed from "./StudioRunFeed";

export default function CreativeHarness({
  projectId,
  productId,
  onActiveChange,
  mode = "workspace",
  children,
  onCreativesGenerated,
  brandId = null,
  reloadToken = 0,
}: {
  projectId: string;
  brandId?: string | null;
  productId: string | null;
  onActiveChange?: (active: boolean) => void;
  onCreativesGenerated?: () => void;
  /** workspace: the campaign page; studio: the full research view; panel: the Studio panel feed. */
  mode?: "workspace" | "studio" | "panel";
  /** Change it to reload the run now, keeping what is on screen. */
  reloadToken?: number;
  children?: ReactNode;
}) {
  const { t } = useLanguage();
  const { run, goal, available, loading, busy, error, pendingBrief, perform } =
    useCreativeRun(projectId, {
      productId,
      startsBrief: mode === "workspace",
      reloadToken,
    });
  const [pickedAdIds, setPickedAdIds] = useState<readonly string[]>([]);
  const [importedReferences, setImportedReferences] = useState<
    readonly ImportedReference[]
  >([]);
  const [isImporting, setIsImporting] = useState(false);
  const referenceCount = pickedAdIds.length + importedReferences.length;
  const angleCreatives = useAngleCreatives(
    projectId,
    brandId,
    productId,
    onCreativesGenerated,
  );
  const active = run?.status === "queued" || run?.status === "running";
  const reviewing = run?.status === "awaiting_review";
  // Older running workers do not yet save executionStartedAt.
  const savedStart =
    run?.executionStartedAt ??
    Date.parse(run?.events[0]?.at ?? run?.createdAt ?? "");
  const startedAt = Number.isFinite(savedStart) ? savedStart : undefined;
  const timer =
    run?.status === "running" && startedAt !== undefined ? (
      <ResearchTimer key={`${run.id}-${startedAt}`} startedAt={startedAt} />
    ) : null;

  useEffect(() => {
    onActiveChange?.(active || reviewing);
  }, [active, reviewing, onActiveChange]);
  const adsProgress = angleAdsProgress(run?.angleAds);
  // Each ad the server finishes reloads the creatives shown under the research.
  const adsMade = useRef(adsProgress.made);
  useEffect(() => {
    if (adsProgress.made > adsMade.current) onCreativesGenerated?.();
    adsMade.current = adsProgress.made;
  }, [adsProgress.made, onCreativesGenerated]);
  const generateFromAngle = (angle: CreativeAngle) => {
    if (!run) return;
    const candidates = referenceAdCandidates(run);
    const picked: AngleReference[] = [
      ...candidates
        .filter(({ adId }) => pickedAdIds.includes(adId))
        .map((ad) => ({ source: "research" as const, ad })),
      ...importedReferences.map(({ id, advertiser }) => ({
        source: "imported" as const,
        id,
        advertiser,
      })),
    ];
    void angleCreatives.generate(angle, picked, candidates);
  };
  const decideAngle = (
    angleId: string,
    decision: "approved" | "rejected",
    feedback: string,
  ) =>
    run &&
    void perform(() =>
      reviewCreativeAngle(projectId, run.id, angleId, decision, feedback),
    );
  const retryAds = () =>
    run && void perform(() => retryAngleAds(projectId, run.id));
  if (mode === "panel")
    return (
      <StudioRunFeed
        run={run}
        isLoading={loading}
        busy={busy}
        timer={timer}
        angleCreatives={angleCreatives}
        onGenerate={generateFromAngle}
        onDecide={decideAngle}
        onRetryAds={retryAds}
      >
        {children}
      </StudioRunFeed>
    );
  if (mode === "studio") {
    return (
      <StudioResearchView
        run={run}
        isLoading={loading}
        busy={busy}
        canResume={available}
        error={error}
        timer={timer}
        angleCreatives={angleCreatives}
        onStop={() =>
          run &&
          void perform(() => controlCreativeHarness(projectId, run.id, "stop"))
        }
        onResume={() =>
          run &&
          void perform(() =>
            controlCreativeHarness(projectId, run.id, "resume"),
          )
        }
        picking={{
          selectedIds: pickedAdIds,
          canPickMore: referenceCount < MAX_REFERENCE_ADS,
          onToggle: (adId) =>
            setPickedAdIds((current) =>
              current.includes(adId)
                ? current.filter((id) => id !== adId)
                : [...current, adId],
            ),
        }}
        referenceSelection={{
          projectId,
          pickedCount: pickedAdIds.length,
          imported: importedReferences,
          disabled: isImporting || angleCreatives.isGenerating,
          onImport: (reference) =>
            setImportedReferences((current) => [...current, reference]),
          onRemoveImported: (id) =>
            setImportedReferences((current) =>
              current.filter((reference) => reference.id !== id),
            ),
          onBusyChange: setIsImporting,
        }}
        onGenerate={generateFromAngle}
        onDecide={decideAngle}
        onRetryAds={retryAds}
      >
        {children}
      </StudioResearchView>
    );
  }

  return (
    <section aria-label={t("Creative strategy")} className="py-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t("Loading research…")}
          </p>
        ) : run ? (
          <RunStatusLine run={run} timer={timer} ads={adsProgress} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {pendingBrief
              ? productId
                ? t("Starting research…")
                : t("Choose the product for this test above to start.")
              : t("Nothing is running for this creative yet.")}
          </p>
        )}
        <div className="flex items-center gap-2">
          {run && active && (
            <button
              disabled={busy}
              onClick={() =>
                void perform(() =>
                  controlCreativeHarness(projectId, run.id, "stop"),
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm"
            >
              <Square size={13} />
              {t("Stop")}
            </button>
          )}
          {run && ["stopped", "failed"].includes(run.status) && (
            <button
              disabled={busy || !available}
              onClick={() =>
                void perform(() =>
                  controlCreativeHarness(projectId, run.id, "resume"),
                )
              }
              className="rounded-lg border border-border px-3 py-1.5 text-sm disabled:opacity-40"
            >
              {t("Retry")}
            </button>
          )}
          {!loading && !run && !pendingBrief && (
            <button
              type="button"
              disabled={busy || !available || !productId || !goal}
              onClick={() => void perform(() => launchCreativeHarness(projectId))}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3 py-1.5 text-sm text-background disabled:opacity-40"
            >
              <Play size={13} /> {t("Make ads")}
            </button>
          )}
        </div>
      </div>
      {run && (
        <details className="mt-3 text-sm text-muted-foreground">
          <summary className="cursor-pointer list-none hover:text-foreground">
            {run.productName}
            <span className="ml-2 text-xs underline underline-offset-2">
              {t("Show brief")}
            </span>
          </summary>
          <p className="mt-2 leading-relaxed">{run.objective}</p>
        </details>
      )}
      {run?.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {run.error}
        </p>
      )}
      {!adsProgress.isMaking && adsProgress.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {adsProgress.error}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
