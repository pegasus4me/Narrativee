"use client";

import Link from "next/link";
import CampaignContextSummary from "./CampaignContextSummary";
import { GOAL_ICONS } from "./campaign-goal-icons";
import type { CampaignContext } from "@/lib/api/studio";
import { campaignGoals, type CampaignGoal } from "@/lib/api/studio";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  CirclePause,
  Eye,
  LoaderCircle,
  Play,
  Square,
  Target,
} from "lucide-react";
import { useLanguage } from "../providers/language-context";
import {
  getCreativeHarness,
  launchCreativeHarness,
  controlCreativeHarness,
  reviewCreativeAngle,
  type CreativeRun,
} from "@/lib/api/harness";
import { useAngleCreatives } from "./useAngleCreatives";
import { topCompetitorHighlights } from "@/lib/angle-creative-brief";
import CreativeAgentTeam from "./CreativeAgentTeam";
import ResearchTimer from "./ResearchTimer";
import { StudioResearchView } from "./research";

const labels = {
  queued: "Research is queued",
  running: "Researching your product and competitors",
  awaiting_review: "Your creative angles are ready",
  completed: "Review complete",
  stopped: "Research paused",
  failed: "Research needs attention",
};

export default function CreativeHarness({
  projectId,
  productId,
  onActiveChange,
  mode = "workspace",
  showTeam = false,
  children,
  onCreativesGenerated,
  brandId = null,
}: {
  projectId: string;
  brandId?: string | null;
  productId: string | null;
  onActiveChange?: (active: boolean) => void;
  onCreativesGenerated?: () => void;
  mode?: "workspace" | "studio";
  showTeam?: boolean;
  children?: ReactNode;
}) {
  const { t } = useLanguage();
  const [run, setRun] = useState<CreativeRun | null>(null);
  const [campaignContext, setCampaignContext] = useState<CampaignContext>({});
  const [goal, setGoal] = useState<CampaignGoal | null>(null);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        setCampaignContext(result.campaignContext ?? {});
        setCampaignId(result.campaignId);
        setError(null);
        if (result.run && ["queued", "running"].includes(result.run.status))
          timer = setTimeout(refresh, 2500);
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
  }, [projectId, busy, t]);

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
  if (mode === "studio") {
    return (
      <StudioResearchView
        run={run}
        isLoading={loading}
        busy={busy}
        canResume={available}
        error={error}
        timer={timer}
        startedAt={startedAt}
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
        onGenerate={(angle) =>
          run &&
          void angleCreatives.generate(angle, topCompetitorHighlights(run))
        }
        onDecide={(angleId, decision, feedback) =>
          run &&
          void perform(() =>
            reviewCreativeAngle(projectId, run.id, angleId, decision, feedback),
          )
        }
      >
        {children}
      </StudioResearchView>
    );
  }

  return (
    <section aria-label={t("Creative strategy")} className="py-1">
      {showTeam && (
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-0 flex-1">
            <CreativeAgentTeam
              activeAgent={run?.status === "running" ? run.activeAgent : null}
              startedAt={startedAt}
            />
          </div>
          {run && (
            <Link
              href={`/workspace/studio/${projectId}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Eye size={15} /> {t("Open in Studio")}
            </Link>
          )}
        </div>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        {t(
          "Atlas researches your product and competitors. Milo develops creative angles when Atlas briefs them.",
        )}
      </p>
      {loading ? (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {t("Loading research…")}
        </p>
      ) : (
        <>
          {!active && !reviewing && (
            <form
              className="mt-5 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void perform(() => launchCreativeHarness(projectId));
              }}
            >
              <p className="flex items-center gap-2 text-sm">
                {(() => {
                  const Icon = goal ? GOAL_ICONS[goal] : Target;
                  return (
                    <Icon
                      size={16}
                      aria-hidden="true"
                      className="shrink-0 text-muted-foreground"
                    />
                  );
                })()}
                <span className="text-muted-foreground">
                  {t("Campaign objective")}:
                </span>{" "}
                <span className="font-semibold">
                  {t(
                    campaignGoals.find((option) => option.id === goal)?.label ??
                      "Not set",
                  )}
                </span>
              </p>
              <CampaignContextSummary context={campaignContext} />
              {!goal && campaignId && (
                <Link
                  href={`/workspace/campaigns/${campaignId}`}
                  className="text-sm underline"
                >
                  {t("Choose an objective in the campaign folder")}
                </Link>
              )}
              <button
                type="submit"
                disabled={busy || !available || !productId || !goal}
                className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm text-background disabled:opacity-40"
              >
                <Play size={14} /> {t("Launch research")}
              </button>
              {!productId && (
                <p className="text-xs text-muted-foreground">
                  {t("Choose a product above to get started.")}
                </p>
              )}
              {!available && (
                <p role="status" className="text-xs text-muted-foreground">
                  {t(
                    "Autonomous research is being set up. Please try again shortly.",
                  )}
                </p>
              )}
            </form>
          )}
          {run && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    {active && (
                      <LoaderCircle
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    {timer}
                  </span>
                  <p
                    role="status"
                    className="flex items-center gap-2 text-sm font-medium"
                  >
                    {run.status === "completed" && (
                      <CircleCheck
                        size={16}
                        aria-hidden="true"
                        className="text-emerald-600"
                      />
                    )}
                    {run.status === "failed" && (
                      <CircleAlert
                        size={16}
                        aria-hidden="true"
                        className="text-destructive"
                      />
                    )}
                    {run.status === "stopped" && (
                      <CirclePause
                        size={16}
                        aria-hidden="true"
                        className="text-muted-foreground"
                      />
                    )}
                    {t(labels[run.status])}
                  </p>
                </div>
                {active && (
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
                {["stopped", "failed"].includes(run.status) && (
                  <button
                    disabled={busy || !available}
                    onClick={() =>
                      void perform(() =>
                        controlCreativeHarness(projectId, run.id, "resume"),
                      )
                    }
                    className="rounded-lg border border-border px-3 py-1.5 text-sm disabled:opacity-40"
                  >
                    {t("Resume research")}
                  </button>
                )}
              </div>
              <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer list-none hover:text-foreground">
                  {run.productName}
                  <span className="ml-2 text-xs underline underline-offset-2">
                    {t("Show brief")}
                  </span>
                </summary>
                <p className="mt-2 leading-relaxed">{run.objective}</p>
              </details>
              {run.error && (
                <p role="alert" className="text-sm text-destructive">
                  {run.error}
                </p>
              )}
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
