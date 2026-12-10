"use client";

import { useLanguage } from "../providers/language-context";
import type { SessionNeed } from "./session-steps";
import { PRIMARY_ACTION } from "./session-styles";

export interface NeedActions {
  readonly products: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
  }>;
  readonly busy: boolean;
  readonly onChooseProduct: (productId: string) => void;
  readonly onStart: () => void;
  readonly onRetryRun: () => void;
  readonly onRetryAds: () => void;
  readonly onNextRound: () => void;
}

/** The one thing the round waits on, with the button that does it. */
export default function NeedCard({
  need,
  actions,
}: {
  need: SessionNeed;
  actions: NeedActions;
}): React.ReactNode {
  const { t } = useLanguage();
  const body: Record<
    SessionNeed["kind"],
    { title: string; text: string | null; action: React.ReactNode }
  > = {
    product: {
      title: t("Which product is this test for?"),
      text: t("I start researching as soon as I know the product."),
      action: (
        <select
          aria-label={t("Product")}
          value=""
          disabled={actions.busy}
          onChange={(event) => actions.onChooseProduct(event.target.value)}
          className="h-9 max-w-64 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-sm"
        >
          <option value="">{t("Choose a product")}</option>
          {actions.products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>
      ),
    },
    start: {
      title: t("Ready when you are"),
      text: t(
        "I'll read your customers and competitors, place bets and make the ads.",
      ),
      action: (
        <button
          type="button"
          disabled={actions.busy}
          onClick={actions.onStart}
          className={PRIMARY_ACTION}
        >
          {t("Start the research")}
        </button>
      ),
    },
    "retry-run": {
      title: t("I stopped before finishing"),
      text: need.kind === "retry-run" ? need.error : null,
      action: (
        <button
          type="button"
          disabled={actions.busy}
          onClick={actions.onRetryRun}
          className={PRIMARY_ACTION}
        >
          {t("Pick up where I stopped")}
        </button>
      ),
    },
    "retry-ads": {
      title: t("An ad could not be made"),
      text: need.kind === "retry-ads" ? need.error : null,
      action: (
        <button
          type="button"
          disabled={actions.busy}
          onClick={actions.onRetryAds}
          className={PRIMARY_ACTION}
        >
          {t("Try again")}
        </button>
      ),
    },
    launch: {
      title: t("Launch these ads"),
      text: t(
        "Download each ad and upload it to Ads Manager without renaming the file. I'll read its results here once Meta is connected.",
      ),
      action: null,
    },
    "next-round": {
      title: t("The results are in"),
      text:
        need.kind === "next-round"
          ? t(
              "{won} bets beat your average and {lost} fell short. The next round builds on the winners with new hooks and drops the losers.",
            )
              .replace("{won}", String(need.won))
              .replace("{lost}", String(need.lost))
          : null,
      action: (
        <button
          type="button"
          disabled={actions.busy}
          onClick={actions.onNextRound}
          className={PRIMARY_ACTION}
        >
          {t("Start the next round")}
        </button>
      ),
    },
  };
  const { title, text, action } = body[need.kind];
  return (
    <li className="flex flex-col gap-1">
      <p className="m-0 text-xs text-muted-foreground">{t("Needs you")}</p>
      <p className="m-0 text-sm font-semibold text-foreground">{title}</p>
      {text && <p className="m-0 text-sm text-muted-foreground">{text}</p>}
      {action && (
        <div className="mt-2 flex flex-wrap items-center gap-2">{action}</div>
      )}
    </li>
  );
}
