"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startNextRound } from "@/lib/api/harness";
import { leaveBrief } from "../studio/brief-handoff";
import { useLanguage } from "../providers/language-context";
import { PRIMARY_ACTION } from "../campaign-session/session-styles";
import CampaignPerformance from "./CampaignPerformance";
import type { HomeCampaignRow } from "./home-campaigns.types";

/** What the campaign is doing, in one line: the strategist's step, its verdicts or its status. */
function statusLine(row: HomeCampaignRow, t: (key: string) => string): string {
  const { status, latestRound } = row;
  const results = latestRound?.results;
  const label =
    status.count === null
      ? t(status.label)
      : `${status.count} ${t(status.label)}`;
  if (status.group === "working" && latestRound?.activity)
    return latestRound.activity;
  if (!results) return label;
  const verdicts = [
    results.won && `${results.won} ${t("beat your average")}`,
    results.lost && `${results.lost} ${t("fell short")}`,
    results.spending && `${results.spending} ${t("still spending")}`,
  ].filter(Boolean);
  return [label, ...verdicts].join(" · ");
}

/** The mark before a campaign: pink when it needs the brand, pulsing while the strategist works on it. */
function Marker({
  group,
}: {
  group: HomeCampaignRow["status"]["group"];
}): React.ReactNode {
  if (group === "needs")
    return (
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full bg-[#FF00C8]"
      />
    );
  if (group === "working")
    return (
      <span
        aria-hidden
        className="size-1.5 shrink-0 animate-pulse rounded-full bg-[#FF00C8]"
      />
    );
  return <span aria-hidden className="size-1.5 shrink-0" />;
}

/** One campaign: its name and product, what it is doing now, its results trend when live, and the button when it waits on the brand. */
export default function CampaignRow({
  brandId,
  row,
}: {
  brandId: string;
  row: HomeCampaignRow;
}): React.ReactNode {
  const { t } = useLanguage();
  const router = useRouter();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { status } = row;
  const href = `/workspace/campaigns/${row.id}`;

  async function startNext(projectId: string) {
    setIsStarting(true);
    setError(null);
    try {
      const next = await startNextRound(projectId);
      // The new round starts its research from this brief as soon as the campaign opens.
      leaveBrief(next.projectId, next.brief);
      router.push(href);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The next round could not start"),
      );
      setIsStarting(false);
    }
  }

  return (
    <li className="flex flex-col gap-1 py-2">
      <div className="flex items-center gap-4">
        <Link
          href={href}
          className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Marker group={status.group} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-foreground">
              {status.needsYou && (
                <span className="sr-only">{t("Needs you")}: </span>
              )}
              {row.title}
              {row.productNames.length > 0 && (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {row.productNames.join(", ")}
                </span>
              )}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {statusLine(row, t)}
            </span>
          </span>
        </Link>
        {status.stage === "live" && (
          <span className="hidden shrink-0 sm:block">
            <CampaignPerformance brandId={brandId} campaignId={row.id} />
          </span>
        )}
        {status.nextRoundFrom && (
          <button
            type="button"
            disabled={isStarting}
            onClick={() => void startNext(status.nextRoundFrom!)}
            className={`${PRIMARY_ACTION} shrink-0`}
          >
            {t("Start the next round")}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="m-0 pl-6 text-xs text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
