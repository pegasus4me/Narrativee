"use client";

import type { StudioChat, StudioCreativeSummary } from "@/lib/api/studio";
import { retryAngleAds, controlCreativeHarness } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import { useCreativeRun } from "../studio/use-creative-run";
import type { NeedActions } from "./NeedCard";
import RoundFeed from "./RoundFeed";
import { roundSession } from "./session-steps";

/** An earlier round, folded to one line until opened; its feed is the same as a live one. */
export default function PastRound({
  number,
  project,
  creatives,
  brandName,
  products,
}: {
  number: number;
  project: StudioChat;
  creatives: readonly StudioCreativeSummary[];
  brandName?: string;
  products: NeedActions["products"];
}): React.ReactNode {
  const { t } = useLanguage();
  const { run, busy, pendingBrief, perform } = useCreativeRun(project.id, {
    productId: project.productId ?? null,
  });
  const round = roundSession({
    run,
    hasProduct: Boolean(project.productId),
    pendingBrief,
    adCount: creatives.length,
    isLatest: false,
  });
  const actions: NeedActions = {
    products,
    busy,
    onChooseProduct: () => undefined,
    onStart: () => undefined,
    onRetryRun: () =>
      run &&
      void perform(() => controlCreativeHarness(project.id, run.id, "resume")),
    onRetryAds: () =>
      run && void perform(() => retryAngleAds(project.id, run.id)),
    onNextRound: () => undefined,
  };
  return (
    <details>
      <summary className="flex cursor-pointer list-none items-center gap-3 py-2 text-sm">
        <span className="font-semibold text-foreground">
          {t("Round {n}").replace("{n}", String(number))}
        </span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {project.title}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("{n} ads").replace("{n}", String(creatives.length))}
        </span>
      </summary>
      <div className="pt-4">
        <RoundFeed
          items={round.items}
          run={run}
          creatives={creatives}
          brandName={brandName}
          actions={actions}
        />
      </div>
    </details>
  );
}
