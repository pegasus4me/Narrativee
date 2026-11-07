import Link from "next/link";
import { useLanguage } from "@/app/components/providers/language-context";
import type { MetaConnectionState } from "./use-meta-connection-state";

interface EmptyStateCopy {
  readonly title: string;
  readonly body: string;
  /** Label of the button that leads to Integrations; none when there is nothing to do. */
  readonly action?: string;
}

const WAITING_FOR_SPEND =
  "Results appear here once your ads have spent and the daily sync has run.";

function copyFor(state: MetaConnectionState): EmptyStateCopy | null {
  switch (state.kind) {
    case "loading":
      return null;
    case "not-connected":
      return {
        title: "Your Meta results will show here",
        body: "Connect Meta Ads and run a campaign to see spend and revenue across all your campaigns.",
        action: "Connect Meta",
      };
    case "expired":
      return {
        title: "Your Meta connection expired",
        body: "Reconnect Meta to keep your results up to date.",
        action: "Reconnect Meta",
      };
    case "needs-account":
      return {
        title: "Meta is connected",
        body: "Choose the ad account to read your results from.",
        action: "Choose ad account",
      };
    case "ready":
      return {
        title: state.accountName
          ? "Connected to {account}"
          : "Your Meta results will show here",
        body: WAITING_FOR_SPEND,
      };
    case "unknown":
      return {
        title: "Your Meta results will show here",
        body: WAITING_FOR_SPEND,
      };
  }
}

/** Centered note over the empty chart that says what is actually missing, not just "connect". */
export default function HomePerformanceEmptyState({
  state,
}: {
  state: MetaConnectionState;
}): React.ReactNode {
  const { t } = useLanguage();
  const copy = copyFor(state);
  if (!copy) return null;
  const accountName = state.kind === "ready" ? (state.accountName ?? "") : "";

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
      <p className="text-sm font-medium">
        {t(copy.title).replace("{account}", accountName)}
      </p>
      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
        {t(copy.body)}
      </p>
      {copy.action && (
        <Link
          href="/workspace/integrations"
          className="mt-3 inline-flex items-center rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background hover:opacity-90"
        >
          {t(copy.action)}
        </Link>
      )}
    </div>
  );
}
