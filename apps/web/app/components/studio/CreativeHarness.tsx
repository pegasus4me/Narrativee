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
import CreativeAngleReview from "./CreativeAngleReview";
import { useAngleCreatives } from "./useAngleCreatives";
import { topCompetitorHighlights } from "@/lib/angle-creative-brief";
import CreativeAgentTeam from "./CreativeAgentTeam";
import ResearchTimer from "./ResearchTimer";

const labels = {
  queued: "Research is queued",
  running: "Researching your product and competitors",
  awaiting_review: "Your creative angles are ready",
  completed: "Review complete",
  stopped: "Research paused",
  failed: "Research needs attention",
};

function formatResearchSummary(summary: string) {
  const match =
    /(?:\b(?:\d+|one|two|three|four|five)\s+)?distinct directions?:\s*(.*?)(?=\.\s|$)/i.exec(
      summary,
    );
  if (!match || match.index === undefined) {
    return { introduction: summary, directions: [], notes: [] };
  }

  const introduction = summary
    .slice(0, match.index)
    .trim()
    .replace(/[.\s]+$/, "");
  const directions = (match[1] ?? "")
    .replace(/,\s+and\s+/i, ", ")
    .split(/,\s+/)
    .map((direction) => direction.trim())
    .filter(Boolean);
  const remaining = summary
    .slice(match.index + match[0].length)
    .trim()
    .replace(/^[.!?\s]+/, "");
  const notes =
    remaining.match(/[^.!?]+[.!?]?/g)?.map((note) => note.trim()) ?? [];

  return { introduction, directions, notes };
}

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
  const proposalSummary = run?.proposals
    ? formatResearchSummary(run.proposals.summary)
    : null;
  const summaryEvidence = proposalSummary?.notes.find((note) =>
    /evidence|ads?/i.test(note),
  );
  const summaryCaveats =
    proposalSummary?.notes.filter((note) =>
      /verified|invent|confirm|uncertain/i.test(note),
    ) ?? [];
  const summaryOtherNotes =
    proposalSummary?.notes.filter(
      (note) => note !== summaryEvidence && !summaryCaveats.includes(note),
    ) ?? [];

  if (mode === "studio") {
    return (
      <section
        aria-label={t("Creative strategy")}
        className="grid min-w-0 gap-6 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.8fr)]"
      >
        <aside className="min-w-0 space-y-4 rounded-xl border border-border bg-background p-5">
          <h2 className="text-sm font-semibold">{t("Research team")}</h2>
          <CreativeAgentTeam
            activeAgent={run?.status === "running" ? run.activeAgent : null}
            startedAt={startedAt}
          />
          {loading ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t("Loading research…")}
            </p>
          ) : run ? (
            <>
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
                    <Square size={13} /> {t("Stop")}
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
              <p className="text-sm text-muted-foreground">
                {run.productName} · {run.objective}
              </p>
              {(run.error || error) && (
                <p role="alert" className="text-sm text-destructive">
                  {run.error ?? error}
                </p>
              )}
              {!!run.events.length && (
                <div>
                  <h3 className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>{t("Research activity")}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5">
                      {run.events.length}
                    </span>
                  </h3>
                  <ol
                    aria-label={t("Research activity")}
                    className="mt-2 space-y-2"
                  >
                    {run.events.slice(-4).map((event, index) => (
                      <li
                        key={`${event.at}-${run.events.length - 4 + index}`}
                        className="line-clamp-2 border-l border-border pl-3 text-xs leading-5 text-muted-foreground"
                      >
                        {event.message}
                      </li>
                    ))}
                  </ol>
                  {run.events.length > 4 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                        {t("Show full activity log")}
                      </summary>
                      <ol className="mt-2 max-h-80 space-y-2 overflow-y-auto">
                        {run.events.map((event, index) => (
                          <li
                            key={`${event.at}-${index}`}
                            className="line-clamp-3 border-l border-border pl-3 text-xs leading-5 text-muted-foreground"
                          >
                            {event.message}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t(
                "Launch research from the campaign workspace to see the agent activity here.",
              )}
            </p>
          )}
        </aside>
        <div className="min-w-0 space-y-6">
          {run?.competitiveAnalysis && (
            <details className="rounded-lg border border-border bg-background p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                <span>{t("Competitive analysis")}</span>
                <span className="shrink-0 text-xs font-normal text-muted-foreground">
                  {t("Evidence coverage")} {run.competitiveCoverage?.score ?? 0}
                  %
                </span>
              </summary>
              <div className="mt-4 space-y-4 text-sm">
                <p className="text-muted-foreground">
                  {run.competitiveAnalysis.summary}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Coverage scores research completeness, not ad performance.",
                  )}
                </p>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("Competitors reviewed")}
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {run.competitiveAnalysis.competitors.map((competitor) => (
                      <li key={competitor.advertiser}>
                        <span className="font-medium">
                          {competitor.advertiser}
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {t(competitor.relationship)}
                        </span>
                        <p className="text-sm text-muted-foreground">
                          {competitor.positioning}
                        </p>
                        <a
                          href={competitor.sourceUrls[0]}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs underline underline-offset-2"
                        >
                          {t("Evidence source")}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                {!!run.competitiveAnalysis.creativePatterns.length && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("Creative patterns")}
                    </h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {run.competitiveAnalysis.creativePatterns.map(
                        (pattern) => (
                          <li key={pattern.pattern}>
                            <span className="font-medium">
                              {pattern.pattern}:
                            </span>{" "}
                            <span className="text-muted-foreground">
                              {pattern.observation}
                            </span>
                            <a
                              href={pattern.sourceUrls[0]}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-2 text-xs underline underline-offset-2"
                            >
                              {t("Source")}
                            </a>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                {!!run.competitiveAnalysis.performanceSignals.length && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("Published performance signals")}
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {run.competitiveAnalysis.performanceSignals.map(
                        (signal, index) => (
                          <li
                            key={`${signal.platform}-${signal.metric}-${index}`}
                          >
                            <span className="font-medium">
                              {signal.platform} · {signal.metric}:{" "}
                              {signal.value}
                            </span>
                            <p className="text-xs text-muted-foreground">
                              {signal.qualification}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              “{signal.evidenceExcerpt}”
                            </p>
                            <a
                              href={signal.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs underline underline-offset-2"
                            >
                              {t("Source")}
                            </a>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                {!!run.competitiveAnalysis.opportunities.length && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("Creative opportunities")}
                    </h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {run.competitiveAnalysis.opportunities.map((item) => (
                        <li key={item.opportunity}>
                          <span className="font-medium">
                            {item.opportunity}
                          </span>
                          <p className="text-xs text-muted-foreground">
                            {item.rationale}
                          </p>
                          <a
                            href={item.sourceUrls[0]}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs underline underline-offset-2"
                          >
                            {t("Evidence source")}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {!!run.competitiveAnalysis.limitations.length && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("Evidence limits")}
                    </h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                      {run.competitiveAnalysis.limitations.map((limitation) => (
                        <li key={limitation}>{limitation}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          )}
          {!!run?.competitorAds?.length && (
            <section
              aria-label={t("Competitor creatives")}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold">
                {t("Competitor creatives")}{" "}
                <span className="text-muted-foreground">
                  ({run.competitorAds.length})
                </span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {run.competitorAds.slice(0, 6).map((ad) => (
                  <article
                    key={ad.id}
                    className="min-w-0 overflow-hidden rounded-lg border border-border bg-background"
                  >
                    {ad.media[0] && (
                      <a
                        href={ad.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${t("View ad in Meta Ad Library")}: ${ad.advertiser}`}
                      >
                        <img
                          src={ad.media[0]}
                          alt=""
                          loading="lazy"
                          className="h-36 w-full object-cover"
                        />
                      </a>
                    )}
                    <div className="space-y-2 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-medium">
                          {ad.advertiser}
                        </h3>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {ad.active === true
                            ? t("Active")
                            : ad.active === false
                              ? t("Inactive")
                              : t("Status unknown")}
                        </span>
                      </div>
                      {ad.text && (
                        <p className="line-clamp-3 whitespace-pre-line text-xs leading-5 text-muted-foreground">
                          {ad.text}
                        </p>
                      )}
                      {ad.startedAt && (
                        <p className="text-xs text-muted-foreground">
                          {t("Running since")} {ad.startedAt.slice(0, 10)}
                        </p>
                      )}
                      <a
                        href={ad.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-xs underline underline-offset-2"
                      >
                        {t("View in Meta Ad Library")}
                      </a>
                    </div>
                  </article>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {t(
                  "Active or long-running ads are visible examples; their presence does not prove performance.",
                )}
              </p>
            </section>
          )}
          {active && !run?.competitorAds?.length && (
            <p role="status" className="text-xs text-muted-foreground">
              {t(
                "Competitor creatives will appear here as the agents collect them.",
              )}
            </p>
          )}
          {run?.proposals ? (
            <section aria-label={t("Proposed angles")} className="space-y-4">
              <details className="group">
                <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                  {t("Research summary")}
                </summary>
                <div className="mt-3 max-w-3xl space-y-3 text-sm">
                  {proposalSummary?.introduction && (
                    <p className="text-muted-foreground">
                      {proposalSummary.introduction}.
                    </p>
                  )}
                  {!!proposalSummary?.directions.length && (
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("Proposed directions")}
                      </h3>
                      <ul className="mt-1 list-disc space-y-1 pl-5">
                        {proposalSummary.directions.map((direction) => (
                          <li key={direction}>{direction}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {summaryEvidence && (
                    <p>
                      <span className="font-medium">{t("Evidence")}: </span>
                      {summaryEvidence}
                    </p>
                  )}
                  {!!summaryCaveats.length && (
                    <p>
                      <span className="font-medium">
                        {t("Needs confirmation")}:
                      </span>
                      {summaryCaveats.join(" ")}
                    </p>
                  )}
                  {summaryOtherNotes.map((note) => (
                    <p key={note} className="text-muted-foreground">
                      {note}
                    </p>
                  ))}
                </div>
              </details>
              <div>
                <h2 className="text-sm font-semibold">
                  {t("Proposed angles")}
                </h2>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                {run.proposals.angles.map((angle) => (
                  <CreativeAngleReview
                    key={`${run.id}-${angle.id}`}
                    angle={angle}
                    saved={run.decisions[angle.id]}
                    disabled={busy}
                    creativeStatus={angleCreatives.statuses[angle.id]}
                    generateDisabled={angleCreatives.isGenerating}
                    onGenerate={() =>
                      void angleCreatives.generate(
                        angle,
                        topCompetitorHighlights(run),
                      )
                    }
                    onDecide={(decision, feedback) =>
                      void perform(() =>
                        reviewCreativeAngle(
                          projectId,
                          run.id,
                          angle.id,
                          decision,
                          feedback,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </section>
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              {run && active
                ? t(
                    "The agents are researching. Proposed angles will appear here.",
                  )
                : t("No proposed angles yet.")}
            </p>
          )}
          {children}
        </div>
      </section>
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
