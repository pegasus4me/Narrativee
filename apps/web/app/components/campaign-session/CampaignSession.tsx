"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Square } from "lucide-react";
import {
  controlCreativeHarness,
  launchCreativeHarness,
  retryAngleAds,
  startNextRound,
  steerCreativeHarness,
} from "@/lib/api/harness";
import {
  createStudioProject,
  setStudioProjectProduct,
  type StudioChat,
} from "@/lib/api/studio";
import { useBrands } from "../workspace/BrandProvider";
import { leaveBrief } from "../studio/brief-handoff";
import { useLanguage } from "../providers/language-context";
import CampaignShareButton from "../studio/CampaignShareButton";
import { DeleteStudioCampaignButton } from "../studio/StudioTrashButton";
import { angleAdsProgress } from "../studio/angle-ads-progress";
import { useCampaignTest } from "../studio/report";
import { useCreativeRun } from "../studio/use-creative-run";
import type { NeedActions } from "./NeedCard";
import PastRound from "./PastRound";
import PlanRail from "./PlanRail";
import RoundFeed from "./RoundFeed";
import SessionComposer from "./SessionComposer";
import { roundSession, type Round } from "./session-steps";
import { useCampaignRounds } from "./use-campaign-rounds";
import { PRIMARY_ACTION } from "./session-styles";

const STATUS_LABELS: Readonly<Record<Round["status"], string>> = {
  working: "Working…",
  waiting: "Needs you",
  done: "Done",
  idle: "Idle",
};

/**
 * A campaign as the strategist's working session: every round's feed, newest live at the
 * bottom, the round's plan pinned beside it and one message box to steer it.
 */
export default function CampaignSession({
  campaignId,
}: {
  campaignId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const router = useRouter();
  const { active } = useBrands();
  const brandId = active?.id ?? null;
  const { campaign, rounds, creatives, products, loading, error, reload } =
    useCampaignRounds(brandId, campaignId);
  const test = useCampaignTest(brandId, campaignId);
  const current = rounds.at(-1) ?? null;

  if (loading && !campaign)
    return (
      <p role="status" className="p-10 text-sm text-muted-foreground">
        {t("Loading campaign…")}
      </p>
    );
  if (!campaign)
    return (
      <p role="alert" className="p-10 text-sm text-destructive">
        {error ?? t("Campaign not found")}
      </p>
    );

  return (
    // Fills the screen so the message box sits at the bottom even on a short round.
    <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col px-6 pt-6 md:px-10">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="space-y-2">
          <Link
            href="/workspace/home"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> {t("Back to Home")}
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="m-0 text-2xl font-semibold text-foreground">
                {campaign.title}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <CampaignShareButton
                key={campaign.id}
                campaignId={campaign.id}
                shareToken={campaign.shareToken ?? null}
              />
              <DeleteStudioCampaignButton
                campaignId={campaign.id}
                title={campaign.title}
                projectCount={rounds.length}
                onDeleted={() => router.replace("/workspace/home")}
              />
            </div>
          </div>
          {test && (
            <p className="m-0 max-w-3xl text-sm leading-6 text-muted-foreground">
              {test.hypothesis}
            </p>
          )}
        </header>

        {rounds.slice(0, -1).map((project, index) => (
          <PastRound
            key={project.id}
            number={index + 1}
            project={project}
            creatives={creatives.filter(
              ({ projectId }) => projectId === project.id,
            )}
            brandName={active?.name}
            products={products}
          />
        ))}

        {current ? (
          <CurrentRound
            key={current.id}
            number={rounds.length}
            project={current}
            creatives={creatives.filter(
              ({ projectId }) => projectId === current.id,
            )}
            brandName={active?.name}
            products={products}
            winSignal={test?.winSignal ?? null}
            onChanged={reload}
          />
        ) : (
          brandId && (
            <FirstRound
              brandId={brandId}
              campaignId={campaignId}
              onCreated={reload}
            />
          )
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/** The live round: its feed, its plan beside it and the box that steers it. */
function CurrentRound({
  number,
  project,
  creatives,
  brandName,
  products,
  winSignal,
  onChanged,
}: {
  number: number;
  project: StudioChat;
  creatives: Parameters<typeof RoundFeed>[0]["creatives"];
  brandName?: string;
  products: NeedActions["products"];
  winSignal: string | null;
  onChanged: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const productId = project.productId ?? null;
  const { run, busy, error, pendingBrief, perform } = useCreativeRun(
    project.id,
    { productId, startsBrief: true },
  );
  const round = roundSession({
    run,
    hasProduct: Boolean(productId),
    pendingBrief,
    adCount: creatives.length,
  });
  // Each ad the server finishes is read into the round's library.
  const made = angleAdsProgress(run?.angleAds).made;
  const madeBefore = useRef(made);
  useEffect(() => {
    if (made > madeBefore.current) onChanged();
    madeBefore.current = made;
  }, [made, onChanged]);
  const isActive = run?.status === "queued" || run?.status === "running";
  const isFinished =
    Boolean(run?.proposals) &&
    (run?.status === "completed" || run?.status === "awaiting_review");
  const actions: NeedActions = {
    products,
    busy,
    onChooseProduct: (id) => {
      if (!id) return;
      void setStudioProjectProduct(project.id, id).then(onChanged);
    },
    onStart: () => void perform(() => launchCreativeHarness(project.id)),
    onRetryRun: () =>
      run &&
      void perform(() => controlCreativeHarness(project.id, run.id, "resume")),
    onRetryAds: () =>
      run && void perform(() => retryAngleAds(project.id, run.id)),
    onNextRound: () =>
      run &&
      void perform(async () => {
        const next = await startNextRound(project.id);
        // The new round starts its research from this brief as soon as it opens.
        leaveBrief(next.projectId, next.brief);
        onChanged();
        return { run };
      }),
  };
  return (
    <div className="grid flex-1 grid-cols-1 grid-rows-[auto_auto_1fr] gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:grid-rows-[1fr_auto]">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-sm font-semibold text-foreground">
            {t("Round {n}").replace("{n}", String(number))}
          </h2>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{t(STATUS_LABELS[round.status])}</span>
            {run && isActive && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void perform(() =>
                    controlCreativeHarness(project.id, run.id, "stop"),
                  )
                }
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Square size={11} /> {t("Stop")}
              </button>
            )}
          </div>
        </div>
        <RoundFeed
          items={round.items}
          run={run}
          creatives={creatives}
          brandName={brandName}
          actions={actions}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <PlanRail
          round={number}
          plan={round.plan}
          need={round.need}
          winSignal={winSignal}
        />
      </div>
      {/* Spans both columns so the box is centred on the page, not beside the plan. */}
      <div className="sticky bottom-0 w-full max-w-2xl self-end justify-self-center bg-background pb-4 pt-2 lg:col-span-2">
        <SessionComposer
          disabled={busy || !productId}
          revises={isFinished}
          onSend={(text) =>
            perform(() => steerCreativeHarness(project.id, text, isFinished))
          }
        />
        <p className="m-0 mt-1.5 text-center text-xs text-muted-foreground">
          {isFinished
            ? t(
                "Revising replaces this round's angles; the ads already made stay.",
              )
            : t("Your message steers the round in progress.")}
        </p>
      </div>
    </div>
  );
}

/** A campaign made by hand has no round yet: the first one starts here. */
function FirstRound({
  brandId,
  campaignId,
  onCreated,
}: {
  brandId: string;
  campaignId: string;
  onCreated: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const create = () =>
    void createStudioProject(brandId, campaignId, t("Round 1")).then(() => {
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      onCreated();
    });
  return (
    <div className="flex flex-col gap-1">
      <p className="m-0 text-xs text-muted-foreground">{t("Needs you")}</p>
      <p className="m-0 text-sm font-semibold text-foreground">
        {t("Start the first round")}
      </p>
      <button
        type="button"
        onClick={create}
        className={`mt-2 self-start ${PRIMARY_ACTION}`}
      >
        {t("Start")}
      </button>
    </div>
  );
}
