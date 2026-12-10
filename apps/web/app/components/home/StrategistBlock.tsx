"use client";

import { useLanguage } from "../providers/language-context";
import ProposalCard from "./ProposalCard";
import { timeAgo } from "./research-timeline-view";
import StrategyMemoView from "./StrategyMemoView";
import { useProposalActions } from "./use-proposal-actions";
import { useStrategist } from "./use-strategist";

/** The autopilot strategist on the home: its latest read of the brand, the tests it proposes, and its running strategy. */
export default function StrategistBlock({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { t, language } = useLanguage();
  const { state, isLoading, error, remove } = useStrategist(brandId);
  const actions = useProposalActions(brandId, remove);

  if (isLoading) return null;
  if (error || !state)
    return (
      <p role="alert" className="m-0 text-sm text-destructive">
        {t(error ?? "Could not load your strategist")}
      </p>
    );

  const { review, proposals } = state;
  return (
    <section aria-label={t("Your strategist")} className="flex flex-col gap-3">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-sm font-semibold text-foreground">
          {t("Your strategist")}
        </h2>
        {review && (
          <p className="m-0 text-xs text-muted-foreground">
            {t("Reviewed")} {timeAgo(review.at, new Date(), language)}
          </p>
        )}
      </header>
      <p className="m-0 text-sm text-muted-foreground">
        {review
          ? review.note
          : t(
              "Your strategist reviews your brand every morning, once monitoring has run, and proposes a test when the evidence is strong.",
            )}
      </p>
      {proposals.length > 0 && (
        <ul
          aria-label={t("Proposed tests")}
          className="m-0 flex list-none flex-col gap-3 p-0"
        >
          {proposals.map((proposal) => (
            <ProposalCard
              key={proposal.id}
              proposal={proposal}
              isBusy={actions.busyId === proposal.id}
              isDisabled={actions.busyId !== null}
              onStart={() => void actions.start(proposal.id)}
              onDismiss={() => void actions.dismiss(proposal.id)}
            />
          ))}
        </ul>
      )}
      {actions.error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {t(actions.error)}
        </p>
      )}
      {review && <StrategyMemoView strategy={review.strategy} />}
    </section>
  );
}
