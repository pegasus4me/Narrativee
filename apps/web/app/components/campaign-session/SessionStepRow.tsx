"use client";

import { Check } from "lucide-react";
import type { CreativeRun } from "@/lib/api/harness";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";
import AudienceInsights from "../studio/research/AudienceInsights";
import AccountRead from "./AccountRead";
import AdsOutput from "./AdsOutput";
import BetsOutput from "./BetsOutput";
import CompetitorsOutput from "./CompetitorsOutput";
import HooksOutput from "./HooksOutput";
import ResultsOutput from "./ResultsOutput";
import type { PlanStepId } from "./session-steps";
import VoicesRead, { voicesRead } from "./VoicesRead";

const RUNNING_TITLES: Readonly<Record<PlanStepId, string>> = {
  customers:
    "Reading reviews on Trustpilot and Amazon, Reddit threads and TikTok comments…",
  competitors: "Studying competitor ads…",
  bets: "Placing bets…",
  hooks: "Writing and scoring hooks…",
  ads: "Making the ads…",
  launch: "Waiting for launch",
  results: "Watching results…",
  next: "Planning the next round…",
};

/** Steps whose output is the evidence behind the ads: shown on request. */
const FOLDED_STEPS: readonly PlanStepId[] = [
  "customers",
  "competitors",
  "bets",
  "hooks",
];

/** The round's verdicts so far, as counts. */
function resultsTitle(run: CreativeRun, t: (key: string) => string): string {
  const angles = run.roundResults?.angles ?? [];
  const count = (verdict: string) =>
    String(angles.filter((angle) => angle.verdict === verdict).length);
  return t(
    "Results so far: {won} winning, {lost} losing, {early} still spending",
  )
    .replace("{won}", count("winning"))
    .replace("{lost}", count("losing"))
    .replace("{early}", count("too_early"));
}

/** What a finished step did, with its numbers. */
function doneTitle(
  id: PlanStepId,
  run: CreativeRun,
  adCount: number,
  t: (key: string) => string,
): string {
  const angles = run.proposals?.angles ?? [];
  const advertisers = new Set(
    (run.competitorAds ?? []).map(({ advertiser }) => advertiser),
  ).size;
  const hooks = angles.reduce(
    (sum, angle) => sum + (angle.hookOptions?.length ?? 1),
    0,
  );
  const titles: Partial<Record<PlanStepId, string>> = {
    customers: run.productResearch
      ? t("Read {quotes} reviews and comments: {n} insights")
          .replace("{quotes}", String(voicesRead(run)))
          .replace("{n}", String(run.audienceInsights?.length ?? 0))
      : t("Read your customers and the market: {n} insights").replace(
          "{n}",
          String(run.audienceInsights?.length ?? 0),
        ),
    competitors: t("Studied {ads} live ads from {brands} competitors")
      .replace("{ads}", String(run.competitorAds?.length ?? 0))
      .replace("{brands}", String(advertisers)),
    bets: t("Placed {n} bets").replace("{n}", String(angles.length)),
    hooks: t("Wrote and scored {n} hooks").replace("{n}", String(hooks)),
    ads: t("Made {n} ads").replace("{n}", String(adCount)),
    results: resultsTitle(run, t),
  };
  return titles[id] ?? t(RUNNING_TITLES[id]);
}

/** One step of the strategist's work: running with a spinner, or done with what it produced. */
export default function SessionStepRow({
  id,
  state,
  run,
  creatives,
  brandName,
}: {
  id: PlanStepId;
  state: "done" | "running";
  run: CreativeRun | null;
  creatives: readonly StudioCreativeSummary[];
  brandName?: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const isDone = state === "done" && run !== null;
  const title = isDone
    ? doneTitle(id, run, creatives.length, t)
    : t(RUNNING_TITLES[id]);
  const heading = (
    <span
      className={`flex items-center gap-3 text-sm font-semibold ${isDone ? "text-foreground" : "text-muted-foreground"}`}
    >
      <span className="flex size-5 shrink-0 items-center justify-center">
        {isDone ? (
          <Check
            size={14}
            aria-hidden="true"
            className="text-muted-foreground"
          />
        ) : (
          <span
            aria-hidden="true"
            className="size-2 animate-pulse rounded-full bg-[#FF00C8]"
          />
        )}
      </span>
      {title}
    </span>
  );
  if (!isDone) return <li>{heading}</li>;
  const body = (
    <div className="mt-3 space-y-4 pl-8">
      {id === "customers" && run.accountHistory !== undefined && (
        <AccountRead history={run.accountHistory} />
      )}
      {id === "customers" && run.productResearch && (
        <VoicesRead research={run.productResearch} />
      )}
      {id === "customers" && (
        <AudienceInsights
          insights={run.audienceInsights ?? []}
          hasHeading={false}
        />
      )}
      {id === "competitors" && <CompetitorsOutput run={run} />}
      {id === "bets" && <BetsOutput run={run} />}
      {id === "hooks" && <HooksOutput run={run} />}
      {id === "results" && <ResultsOutput run={run} />}
      {id === "ads" && (
        <AdsOutput creatives={creatives} brandName={brandName} />
      )}
    </div>
  );
  // The research behind the ads folds away; the ads and results stay open.
  if (!FOLDED_STEPS.includes(id))
    return (
      <li>
        <p className="m-0">{heading}</p>
        {body}
      </li>
    );
  return (
    <li>
      <details>
        <summary className="cursor-pointer list-none">{heading}</summary>
        {body}
      </details>
    </li>
  );
}
