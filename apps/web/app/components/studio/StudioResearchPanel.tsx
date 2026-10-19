"use client";

import { useEffect, useState } from "react";
import { Loader } from "@/components/motion/loader";
import { startStudioResearch, type StudioProject } from "@/lib/api/studio";
import StudioCompetitorPicker from "./StudioCompetitorPicker";
import { useLanguage } from "../providers/language-context";

const runningStatuses = new Set([
  "queued",
  "scraping",
  "synthesizing",
  "discovering_competitors",
  "scanning_competitors",
  "comparing_competitors",
]);

function progressText(status: string, t: (text: string) => string): string {
  switch (status) {
    case "queued":
      return t("Preparing the brand scan…");
    case "scraping":
      return t("Reading the website and collecting brand signals…");
    case "synthesizing":
      return t("Building an evidence-based brand diagnosis…");
    case "discovering_competitors":
      return t("Finding relevant competitors…");
    case "scanning_competitors":
      return t("Reading the selected competitor websites…");
    case "comparing_competitors":
      return t("Comparing positioning and visual patterns…");
    default:
      return t("Exploring the brand…");
  }
}

export default function StudioResearchPanel({
  project,
  busy,
  onUpdated,
  onExplore,
  exploreLabel = "Explore 3 creative directions",
  onboarding = false,
}: {
  project: StudioProject;
  busy: boolean;
  onUpdated: () => void;
  onExplore: () => void;
  exploreLabel?: string;
  onboarding?: boolean;
}) {
  const { t } = useLanguage();
  const analysis = project.analysis;
  const isRunning = Boolean(analysis && runningStatuses.has(analysis.status));
  const needsCompetitors =
    analysis?.status === "awaiting_competitor_confirmation" ||
    analysis?.status === "competitor_analysis_failed";
  const canExplore = Boolean(analysis?.competitorAnalysis) && !isRunning;
  const [website, setWebsite] = useState(project.brandUrl ?? "");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setWebsite(project.brandUrl ?? ""), [project.brandUrl]);

  async function startScan() {
    if (working || busy) return;
    setWorking(true);
    setError(null);
    try {
      await startStudioResearch(project.id, website.trim() || undefined);
      onUpdated();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not start the scan",
      );
    } finally {
      setWorking(false);
    }
  }

  return (
    <section aria-label={t("Brand research")} className="mb-6 pb-6 p-2">
      <h2 className="text-sm font-medium text-ink">{t("Brand research")}</h2>

      {isRunning && analysis && (
        <div className="mt-3 space-y-3" role="status" aria-live="polite">
          <div className="flex items-start gap-2 text-sm leading-6 text-ink-2">
            <Loader
              variant="dither"
              size={16}
              label={t("Research in progress")}
            />
            <span>{progressText(analysis.status, t)}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-hover-2">
            <div
              className="h-full bg-secondary transition-[width] duration-300"
              style={{
                width: `${Math.max(0, Math.min(100, analysis.progress))}%`,
              }}
            />
          </div>
        </div>
      )}

      {(!analysis || analysis.status === "failed") && (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-6 text-ink-2">
            {t(
              "Scan the website to understand the brand before exploring directions.",
            )}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void startScan();
            }}
            className="flex gap-2"
          >
            <input
              type="url"
              required
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://company.com"
              aria-label={t("Brand website URL")}
              className="min-w-0 flex-1 rounded-lg border border-line-strong bg-field px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            />
            <button
              type="submit"
              disabled={working || busy}
              className="rounded-lg bg-ink px-3 py-2 text-sm font-medium text-surface disabled:opacity-50"
            >
              {working || busy
                ? t("Starting…")
                : analysis?.status === "failed"
                  ? t("Retry scan")
                  : t("Scan")}
            </button>
          </form>
        </div>
      )}

      {analysis?.diagnosis && (
        <div className="mt-4 space-y-3">
          <p className="text-sm leading-6 text-ink-2">
            {analysis.diagnosis.summary}
          </p>
          <details className="text-sm text-ink-2">
            <summary className="cursor-pointer font-medium text-ink">
              {t("Review findings and questions")}
            </summary>
            <div className="mt-2 space-y-3">
              {analysis.diagnosis.observations.slice(0, 3).map((item) => (
                <p key={`${item.type}-${item.statement}`}>{item.statement}</p>
              ))}
              {analysis.diagnosis.openQuestions.slice(0, 3).map((item) => (
                <p key={item.question} className="border-l-2 border-line pl-3">
                  {item.question}
                </p>
              ))}
            </div>
          </details>
        </div>
      )}

      {needsCompetitors &&
        analysis &&
        (onboarding ? (
          <details className="mt-5 text-sm text-ink-2">
            <summary className="cursor-pointer">
              {t("Compare competitors (optional)")}
            </summary>
            <StudioCompetitorPicker analysis={analysis} onUpdated={onUpdated} />
          </details>
        ) : (
          <StudioCompetitorPicker analysis={analysis} onUpdated={onUpdated} />
        ))}

      {analysis?.competitorAnalysis && (
        <details className="mt-4 text-sm text-ink-2">
          <summary className="cursor-pointer font-medium text-ink">
            {t("Competitor landscape ready")}
          </summary>
          <div className="mt-2 space-y-2">
            {analysis.competitorAnalysis.categoryPatterns
              .slice(0, 2)
              .map((pattern) => (
                <p key={pattern}>{pattern}</p>
              ))}
            {analysis.competitorAnalysis.differentiationOpportunities
              .slice(0, 2)
              .map((opportunity) => (
                <p key={opportunity}>{opportunity}</p>
              ))}
          </div>
        </details>
      )}

      {(analysis?.error || error) && (
        <p role="alert" className="mt-3 text-xs leading-5 text-destructive">
          {error || analysis?.error}
        </p>
      )}

      {canExplore && !onboarding && (
        <button
          type="button"
          onClick={onExplore}
          disabled={busy}
          className="mt-5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-hover-2 disabled:opacity-50"
        >
          {exploreLabel}
        </button>
      )}
    </section>
  );
}
