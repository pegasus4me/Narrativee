"use client";

import type { StrategistProposal } from "@/lib/api/strategist";
import { campaignGoals } from "@/lib/api/studio";
import CampaignContextSummary from "../studio/CampaignContextSummary";
import { useLanguage } from "../providers/language-context";
import ProposalEvidenceList from "./ProposalEvidenceList";

interface ProposalCardProps {
  readonly proposal: StrategistProposal;
  readonly isBusy: boolean;
  readonly isDisabled: boolean;
  onStart(): void;
  onDismiss(): void;
}

/** One test the strategist proposes: what to run, why now, the findings behind it, and what a win looks like. */
export default function ProposalCard({
  proposal,
  isBusy,
  isDisabled,
  onStart,
  onDismiss,
}: ProposalCardProps): React.ReactNode {
  const { t } = useLanguage();
  const { campaign } = proposal;
  const goal = campaignGoals.find(({ id }) => id === campaign?.goal);
  return (
    // Sized by its own width, so it stacks in the narrow strategist panel and splits in two on the home.
    <li className="@container min-w-0 rounded-xl border border-border p-4">
      {campaign && (
        <section
          aria-label={t("Campaign setup")}
          className="mb-4 border-b border-border pb-4 [&_dl]:mt-2 [&_dl]:text-xs"
        >
          <p className="m-0 text-xs text-muted-foreground">
            {t("Campaign")}
            {goal && ` · ${t(goal.label)}`}
          </p>
          <p className="m-0 text-sm font-semibold text-foreground">
            {campaign.name}
          </p>
          <CampaignContextSummary context={campaign.context} />
        </section>
      )}
      <div className="grid gap-4 @xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @xl:gap-8">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1">
            {proposal.productName && (
              <p className="m-0 text-xs text-muted-foreground">
                {proposal.productName}
              </p>
            )}
            <h3 className="m-0 text-base font-semibold text-foreground">
              {proposal.title}
            </h3>
            <p className="m-0 text-sm text-foreground">{proposal.angle}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="m-0 text-xs font-semibold text-muted-foreground">
              {t("Why now")}
            </p>
            <p className="m-0 text-sm text-muted-foreground">
              {proposal.whyNow}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {proposal.evidence.length > 0 && (
            <>
              <p className="m-0 text-xs font-semibold text-muted-foreground">
                {t("Based on")}
              </p>
              <ProposalEvidenceList evidence={proposal.evidence} />
            </>
          )}
          <p className="m-0 text-xs text-muted-foreground">
            <span className="font-semibold">{t("A win")}:</span>{" "}
            {proposal.winSignal}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onStart}
              disabled={isDisabled}
              className="min-h-9 cursor-pointer rounded-lg bg-[#FF00C8] px-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? t("Starting…") : t("Start this test")}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              disabled={isDisabled}
              className="min-h-9 cursor-pointer rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("Not now")}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
